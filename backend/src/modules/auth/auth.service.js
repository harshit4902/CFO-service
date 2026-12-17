const prisma = require('../../config/database');
const { AppError } = require('../../utils/errors');
const { hashPassword, verifyPassword } = require('../../utils/password');
const {
  OTP_MAX_ATTEMPTS,
  generateOtp,
  generateSecureToken,
  hashValue,
  verifyHashedValue,
  getOtpExpiryDate,
  isCooldownActive,
} = require('../../utils/otp');
const { signAccessToken } = require('../../utils/jwt');
const {
  sendCustomerSignupOtpEmail,
  sendAdminLoginOtpEmail,
  sendForgotPasswordOtpEmail,
} = require('../../services/email.service');

const RESET_TOKEN_EXPIRY_MINUTES = 15;

async function signupCustomer({ name, email, password }) {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new AppError(409, 'Email is already registered.');
  }

  const passwordHash = await hashPassword(password);
  const otp = generateOtp();
  const otpHash = hashValue(otp);
  const otpExpiresAt = getOtpExpiryDate();

  await prisma.pendingRegistration.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      otpHash,
      otpExpiresAt,
      otpAttempts: 0,
      lastOtpSentAt: new Date(),
    },
    create: {
      name,
      email,
      passwordHash,
      otpHash,
      otpExpiresAt,
      otpAttempts: 0,
      lastOtpSentAt: new Date(),
    },
  });

  await sendCustomerSignupOtpEmail(email, otp);

  return {
    requiresOtp: true,
    email,
  };
}

async function verifyCustomerSignupOtp({ email, otp }) {
  const pending = await prisma.pendingRegistration.findUnique({ where: { email } });
  if (!pending) {
    throw new AppError(400, 'No pending registration found for this email.');
  }

  if (pending.otpExpiresAt < new Date()) {
    throw new AppError(400, 'OTP has expired. Please request a new one.');
  }

  if (pending.otpAttempts >= OTP_MAX_ATTEMPTS) {
    throw new AppError(429, 'Maximum OTP verification attempts exceeded. Please request a new OTP.');
  }

  const isValid = verifyHashedValue(otp, pending.otpHash);
  if (!isValid) {
    await prisma.pendingRegistration.update({
      where: { id: pending.id },
      data: { otpAttempts: { increment: 1 } },
    });
    throw new AppError(400, 'Invalid OTP.');
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    await prisma.pendingRegistration.delete({ where: { id: pending.id } });
    throw new AppError(409, 'Email is already registered.');
  }

  await prisma.$transaction([
    prisma.user.create({
      data: {
        name: pending.name,
        email: pending.email,
        passwordHash: pending.passwordHash,
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
    }),
    prisma.pendingRegistration.delete({
      where: { id: pending.id },
    }),
  ]);
}

async function resendCustomerSignupOtp({ email }) {
  const pending = await prisma.pendingRegistration.findUnique({ where: { email } });
  if (!pending) {
    throw new AppError(400, 'No pending registration found for this email.');
  }

  if (isCooldownActive(pending.lastOtpSentAt)) {
    throw new AppError(429, 'Please wait 60 seconds before requesting a new OTP.');
  }

  const otp = generateOtp();
  const otpHash = hashValue(otp);
  const otpExpiresAt = getOtpExpiryDate();

  await prisma.pendingRegistration.update({
    where: { id: pending.id },
    data: {
      otpHash,
      otpExpiresAt,
      otpAttempts: 0,
      lastOtpSentAt: new Date(),
    },
  });

  await sendCustomerSignupOtpEmail(email, otp);
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, 'Invalid email or password.');
  }

  if (user.status !== 'ACTIVE') {
    throw new AppError(403, 'Account is not active.');
  }

  if (user.role === 'ADMIN') {
    const otp = generateOtp();
    const otpHash = hashValue(otp);
    const expiresAt = getOtpExpiryDate();

    const challenge = await prisma.$transaction(async (tx) => {
      await tx.oTPChallenge.updateMany({
        where: {
          userId: user.id,
          purpose: 'ADMIN_LOGIN',
          consumedAt: null,
        },
        data: { consumedAt: new Date() },
      });

      return tx.oTPChallenge.create({
        data: {
          userId: user.id,
          purpose: 'ADMIN_LOGIN',
          otpHash,
          expiresAt,
          attempts: 0,
          lastSentAt: new Date(),
        },
      });
    });

    await sendAdminLoginOtpEmail(user.email, otp);

    return {
      requiresOtp: true,
      challengeId: challenge.id,
    };
  }

  const accessToken = signAccessToken({
    userId: user.id,
    role: user.role,
    tokenVersion: user.tokenVersion,
  });

  const userPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
  };
  if (user.name) userPayload.name = user.name;
  if (user.branchName) userPayload.branchName = user.branchName;

  return {
    accessToken,
    tokenType: 'Bearer',
    user: userPayload,
  };
}

async function verifyAdminLoginOtp({ challengeId, otp }) {
  const challenge = await prisma.oTPChallenge.findUnique({
    where: { id: challengeId },
    include: { user: true },
  });

  if (
    !challenge ||
    challenge.purpose !== 'ADMIN_LOGIN' ||
    challenge.consumedAt !== null ||
    challenge.user.role !== 'ADMIN' ||
    challenge.user.status !== 'ACTIVE'
  ) {
    throw new AppError(400, 'Invalid or expired login challenge.');
  }

  if (challenge.expiresAt < new Date()) {
    throw new AppError(400, 'OTP has expired. Please log in again.');
  }

  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    throw new AppError(429, 'Maximum OTP verification attempts exceeded. Please log in again.');
  }

  const isValid = verifyHashedValue(otp, challenge.otpHash);
  if (!isValid) {
    await prisma.oTPChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError(400, 'Invalid OTP.');
  }

  await prisma.oTPChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  });

  const accessToken = signAccessToken({
    userId: challenge.user.id,
    role: challenge.user.role,
    tokenVersion: challenge.user.tokenVersion,
  });

  return {
    accessToken,
    tokenType: 'Bearer',
    user: {
      id: challenge.user.id,
      email: challenge.user.email,
      role: challenge.user.role,
    },
  };
}

async function resendAdminLoginOtp({ challengeId }) {
  const challenge = await prisma.oTPChallenge.findUnique({
    where: { id: challengeId },
    include: { user: true },
  });

  if (
    !challenge ||
    challenge.purpose !== 'ADMIN_LOGIN' ||
    challenge.consumedAt !== null ||
    challenge.user.role !== 'ADMIN' ||
    challenge.user.status !== 'ACTIVE'
  ) {
    throw new AppError(400, 'Invalid or expired login challenge.');
  }

  if (isCooldownActive(challenge.lastSentAt)) {
    throw new AppError(429, 'Please wait 60 seconds before requesting a new OTP.');
  }

  const otp = generateOtp();
  const otpHash = hashValue(otp);
  const expiresAt = getOtpExpiryDate();

  await prisma.oTPChallenge.update({
    where: { id: challenge.id },
    data: {
      otpHash,
      expiresAt,
      attempts: 0,
      lastSentAt: new Date(),
    },
  });

  await sendAdminLoginOtpEmail(challenge.user.email, otp);
}

async function forgotPassword({ email }) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (
    !user ||
    user.status !== 'ACTIVE' ||
    (user.role !== 'CUSTOMER' && user.role !== 'ANALYST')
  ) {
    return;
  }

  const otp = generateOtp();
  const otpHash = hashValue(otp);
  const expiresAt = getOtpExpiryDate();

  await prisma.$transaction(async (tx) => {
    await tx.oTPChallenge.updateMany({
      where: {
        userId: user.id,
        purpose: 'PASSWORD_RESET',
        consumedAt: null,
      },
      data: { consumedAt: new Date() },
    });

    await tx.oTPChallenge.create({
      data: {
        userId: user.id,
        purpose: 'PASSWORD_RESET',
        otpHash,
        expiresAt,
        attempts: 0,
        lastSentAt: new Date(),
      },
    });
  });

  await sendForgotPasswordOtpEmail(user.email, otp);
}

async function verifyForgotPasswordOtp({ email, otp }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (
    !user ||
    user.status !== 'ACTIVE' ||
    (user.role !== 'CUSTOMER' && user.role !== 'ANALYST')
  ) {
    throw new AppError(400, 'Invalid or expired OTP.');
  }

  const challenge = await prisma.oTPChallenge.findFirst({
    where: {
      userId: user.id,
      purpose: 'PASSWORD_RESET',
      consumedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!challenge) {
    throw new AppError(400, 'Invalid or expired OTP.');
  }

  if (challenge.expiresAt < new Date()) {
    throw new AppError(400, 'OTP has expired. Please request a new one.');
  }

  if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
    throw new AppError(429, 'Maximum OTP verification attempts exceeded.');
  }

  const isValid = verifyHashedValue(otp, challenge.otpHash);
  if (!isValid) {
    await prisma.oTPChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError(400, 'Invalid OTP.');
  }

  const resetToken = generateSecureToken(32);
  const tokenHash = hashValue(resetToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000);

  await prisma.$transaction([
    prisma.oTPChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    }),
    prisma.actionToken.create({
      data: {
        userId: user.id,
        purpose: 'PASSWORD_RESET',
        tokenHash,
        expiresAt,
      },
    }),
  ]);

  return { resetToken };
}

async function resetPassword({ resetToken, newPassword }) {
  const tokenHash = hashValue(resetToken);
  const actionToken = await prisma.actionToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !actionToken ||
    actionToken.purpose !== 'PASSWORD_RESET' ||
    actionToken.consumedAt !== null ||
    actionToken.expiresAt < new Date()
  ) {
    throw new AppError(400, 'Invalid or expired reset token.');
  }

  if (
    actionToken.user.status !== 'ACTIVE' ||
    (actionToken.user.role !== 'CUSTOMER' && actionToken.user.role !== 'ANALYST')
  ) {
    throw new AppError(400, 'Account is not eligible for password reset.');
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: actionToken.userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    }),
    prisma.actionToken.update({
      where: { id: actionToken.id },
      data: { consumedAt: new Date() },
    }),
  ]);
}

async function changePassword({ userId, currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.status !== 'ACTIVE') {
    throw new AppError(401, 'Account is not active.');
  }

  if (user.role === 'ADMIN') {
    throw new AppError(403, 'Admins cannot change password via this endpoint in Phase 1.');
  }

  const isCurrentValid = await verifyPassword(currentPassword, user.passwordHash);
  if (!isCurrentValid) {
    throw new AppError(400, 'Current password is incorrect.');
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      tokenVersion: { increment: 1 },
    },
  });
}

async function validateAnalystActivationToken(token) {
  const tokenHash = hashValue(token);
  const actionToken = await prisma.actionToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !actionToken ||
    actionToken.purpose !== 'ANALYST_ACTIVATION' ||
    actionToken.consumedAt !== null ||
    actionToken.expiresAt < new Date() ||
    actionToken.user.role !== 'ANALYST' ||
    actionToken.user.status !== 'PENDING'
  ) {
    throw new AppError(400, 'Invalid or expired activation token.');
  }

  return { valid: true };
}

async function activateAnalyst({ token, password }) {
  const tokenHash = hashValue(token);
  const actionToken = await prisma.actionToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !actionToken ||
    actionToken.purpose !== 'ANALYST_ACTIVATION' ||
    actionToken.consumedAt !== null ||
    actionToken.expiresAt < new Date() ||
    actionToken.user.role !== 'ANALYST' ||
    actionToken.user.status !== 'PENDING'
  ) {
    throw new AppError(400, 'Invalid or expired activation token.');
  }

  const passwordHash = await hashPassword(password);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: actionToken.userId },
      data: {
        passwordHash,
        status: 'ACTIVE',
      },
    }),
    prisma.actionToken.update({
      where: { id: actionToken.id },
      data: { consumedAt: new Date() },
    }),
  ]);
}

async function logout({ jti, exp }) {
  const expiresAt = exp ? new Date(exp * 1000) : new Date(Date.now() + 60 * 60 * 1000);
  await prisma.revokedToken.upsert({
    where: { tokenId: jti },
    update: { expiresAt },
    create: { tokenId: jti, expiresAt },
  });
}

module.exports = {
  signupCustomer,
  verifyCustomerSignupOtp,
  resendCustomerSignupOtp,
  login,
  verifyAdminLoginOtp,
  resendAdminLoginOtp,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword,
  changePassword,
  validateAnalystActivationToken,
  activateAnalyst,
  logout,
};
