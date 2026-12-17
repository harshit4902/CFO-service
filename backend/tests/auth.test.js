process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-at-least-32-characters-long';
process.env.DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/cfo_service_test?schema=public';

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/services/email.service', () => ({
  sendCustomerSignupOtpEmail: jest.fn().mockResolvedValue(undefined),
  sendAdminLoginOtpEmail: jest.fn().mockResolvedValue(undefined),
  sendForgotPasswordOtpEmail: jest.fn().mockResolvedValue(undefined),
  sendAnalystActivationEmail: jest.fn().mockResolvedValue(undefined),
}));

const app = require('../src/app');
const prisma = require('../src/config/database');
const emailService = require('../src/services/email.service');
const { hashPassword } = require('../src/utils/password');

describe('CFO-Service Phase 1: Auth & RBAC', () => {
  let customerToken;
  let adminToken;
  let analystToken;
  let analystActivationToken;

  beforeAll(async () => {
    await prisma.revokedToken.deleteMany();
    await prisma.actionToken.deleteMany();
    await prisma.oTPChallenge.deleteMany();
    await prisma.pendingRegistration.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Customer Authentication', () => {
    const customerEmail = 'customer@gmail.com';
    const customerPass = 'SecurePass@123';
    const newCustomerPass = 'NewSecurePass@123';

    it('should register a pending customer and send OTP', async () => {
      const res = await request(app)
        .post('/api/v1/auth/signup')
        .send({ name: 'Test Customer', email: 'Customer@Gmail.com', password: customerPass });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.requiresOtp).toBe(true);
      expect(emailService.sendCustomerSignupOtpEmail).toHaveBeenCalledTimes(1);
    });

    it('should reject incorrect OTP', async () => {
      const res = await request(app)
        .post('/api/v1/auth/signup/verify-otp')
        .send({ email: customerEmail, otp: '000000' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should verify OTP and create ACTIVE customer without auto-login', async () => {
      const otp = emailService.sendCustomerSignupOtpEmail.mock.calls[0][1];
      const res = await request(app)
        .post('/api/v1/auth/signup/verify-otp')
        .send({ email: customerEmail, otp });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeUndefined();
    });

    it('should reject duplicate customer email signup', async () => {
      const res = await request(app)
        .post('/api/v1/auth/signup')
        .send({ email: customerEmail, password: customerPass });

      expect(res.status).toBe(409);
    });

    it('should log in customer and return JWT', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: customerEmail, password: customerPass });

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.role).toBe('CUSTOMER');
      customerToken = res.body.data.accessToken;
    });

    it('should reject customer login with wrong password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: customerEmail, password: 'WrongPassword@1' });

      expect(res.status).toBe(401);
    });

    it('should allow customer forgot-password and reset-password flow', async () => {
      const forgotRes = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: customerEmail });
      expect(forgotRes.status).toBe(200);

      const otp = emailService.sendForgotPasswordOtpEmail.mock.calls[0][1];
      const verifyRes = await request(app)
        .post('/api/v1/auth/forgot-password/verify-otp')
        .send({ email: customerEmail, otp });
      expect(verifyRes.status).toBe(200);
      const { resetToken } = verifyRes.body.data;

      const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
        resetToken,
        newPassword: newCustomerPass,
        confirmPassword: newCustomerPass,
      });
      expect(resetRes.status).toBe(200);

      // Old JWT should be invalidated due to tokenVersion increment
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(meRes.status).toBe(401);

      // Login with new password
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: customerEmail, password: newCustomerPass });
      expect(loginRes.status).toBe(200);
      customerToken = loginRes.body.data.accessToken;
    });

    it('should allow customer change-password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          currentPassword: newCustomerPass,
          newPassword: customerPass,
          confirmPassword: customerPass,
        });
      expect(res.status).toBe(200);

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: customerEmail, password: customerPass });
      customerToken = loginRes.body.data.accessToken;
    });
  });

  describe('Admin Authentication & Analyst Management', () => {
    const adminEmail = 'admin@bazaarmoney.com';
    const adminPass = 'AdminSecure@123';
    let challengeId;

    beforeAll(async () => {
      const passwordHash = await hashPassword(adminPass);
      await prisma.user.create({
        data: {
          email: adminEmail,
          passwordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
        },
      });
    });

    it('should require OTP for admin login and not issue JWT yet', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: adminEmail, password: adminPass });

      expect(res.status).toBe(200);
      expect(res.body.data.requiresOtp).toBe(true);
      expect(res.body.data.challengeId).toBeDefined();
      expect(res.body.data.accessToken).toBeUndefined();
      challengeId = res.body.data.challengeId;
    });

    it('should reject incorrect admin OTP', async () => {
      const res = await request(app)
        .post('/api/v1/auth/admin/verify-otp')
        .send({ challengeId, otp: '000000' });

      expect(res.status).toBe(400);
    });

    it('should issue admin JWT after valid OTP verification', async () => {
      const otp = emailService.sendAdminLoginOtpEmail.mock.calls[0][1];
      const res = await request(app)
        .post('/api/v1/auth/admin/verify-otp')
        .send({ challengeId, otp });

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.role).toBe('ADMIN');
      adminToken = res.body.data.accessToken;
    });

    it('should reject non-bazaarmoney.com analyst emails', async () => {
      const invalidEmails = [
        'rahul@gmail.com',
        'rahul@sub.bazaarmoney.com',
        'rahul@bazaarmoney.com.fake.com',
      ];
      for (const email of invalidEmails) {
        const res = await request(app)
          .post('/api/v1/admin/analysts')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'Rahul Sharma', email, branchName: 'Kolkata Branch' });
        expect(res.status).toBe(400);
      }
    });

    it('should create analyst with valid @bazaarmoney.com email and send activation email', async () => {
      const res = await request(app)
        .post('/api/v1/admin/analysts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Rahul Sharma',
          email: 'Rahul.Sharma@BazaarMoney.com',
          branchName: 'Kolkata Branch',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.email).toBe('rahul.sharma@bazaarmoney.com');
      expect(res.body.data.branchName).toBe('Kolkata Branch');
      expect(res.body.data.status).toBe('PENDING');

      analystActivationToken =
        emailService.sendAnalystActivationEmail.mock.calls[0][0].activationToken;
      expect(analystActivationToken).toBeDefined();
    });

    it('should list analysts including branchName', async () => {
      const res = await request(app)
        .get('/api/v1/admin/analysts')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].branchName).toBe('Kolkata Branch');
    });
  });

  describe('Analyst Activation & Authentication', () => {
    const analystEmail = 'rahul.sharma@bazaarmoney.com';
    const analystPass = 'AnalystSecure@123';

    it('should reject analyst login before activation', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: analystEmail, password: analystPass });

      expect(res.status).toBe(401);
    });

    it('should validate activation token and activate analyst', async () => {
      const valRes = await request(app)
        .get('/api/v1/auth/analyst/activate/validate')
        .query({ token: analystActivationToken });
      expect(valRes.status).toBe(200);

      const actRes = await request(app).post('/api/v1/auth/analyst/activate').send({
        token: analystActivationToken,
        password: analystPass,
        confirmPassword: analystPass,
      });
      expect(actRes.status).toBe(200);
    });

    it('should allow analyst login after activation', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: analystEmail, password: analystPass });

      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe('ANALYST');
      analystToken = res.body.data.accessToken;
    });
  });

  describe('Role-Based Authorization & Token Revocation', () => {
    it('should enforce role restrictions on dashboards', async () => {
      expect(
        (await request(app).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${adminToken}`)).status
      ).toBe(200);
      expect(
        (await request(app).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${customerToken}`)).status
      ).toBe(403);
      expect(
        (await request(app).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${analystToken}`)).status
      ).toBe(403);

      expect(
        (await request(app).get('/api/v1/analyst/dashboard').set('Authorization', `Bearer ${analystToken}`)).status
      ).toBe(200);
      expect(
        (await request(app).get('/api/v1/analyst/dashboard').set('Authorization', `Bearer ${adminToken}`)).status
      ).toBe(403);
      expect(
        (await request(app).get('/api/v1/analyst/dashboard').set('Authorization', `Bearer ${customerToken}`)).status
      ).toBe(403);

      expect(
        (await request(app).get('/api/v1/customer/dashboard').set('Authorization', `Bearer ${customerToken}`)).status
      ).toBe(200);
    });

    it('should reject unauthenticated and expired JWTs', async () => {
      expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);

      const expiredToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000000', role: 'CUSTOMER', tokenVersion: 0, jti: 'expired' },
        process.env.JWT_SECRET,
        { expiresIn: -10 }
      );
      expect(
        (await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${expiredToken}`)).status
      ).toBe(401);
    });

    it('should revoke JWT on logout', async () => {
      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(logoutRes.status).toBe(200);

      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(meRes.status).toBe(401);
    });
  });
});
