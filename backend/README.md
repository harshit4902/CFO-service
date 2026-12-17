# CFO-Service — Phase 1: Backend Authentication & RBAC

Backend authentication and role-based access control (RBAC) system for **CFO-Service**, supporting three user roles: `ADMIN`, `ANALYST` (Relationship Manager), and `CUSTOMER`.

---

## 1. Required Software

- **Node.js** (v20+ LTS recommended)
- **npm** (v10+)
- **PostgreSQL** (v14+)

---

## 2. PostgreSQL Setup

Create a database for development and a separate database for automated testing:

```sql
CREATE DATABASE cfo_service;
CREATE DATABASE cfo_service_test;
```

---

## 3. Environment Variable Configuration

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required variables:

- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — Minimum 32-character random secret
- `JWT_EXPIRES_IN` — e.g. `1h`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — Used by `npm run seed:admin`
- `APP_BASE_URL` — e.g. `http://localhost:5000`
- `CORS_ORIGIN` — e.g. `http://localhost:5173`

---

## 4. Prisma Migrations

Run database migrations to create the schema (`User`, `PendingRegistration`, `OTPChallenge`, `ActionToken`, `RevokedToken`):

```bash
npm run db:migrate
```

---

## 5. Admin Account Bootstrap

Create the initial `ADMIN` account using environment variables (`ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`):

```bash
npm run seed:admin
```

This script never overwrites existing credentials and prevents duplicate creation.

---

## 6. Gmail SMTP Setup

1. Enable 2-Step Verification on your Google account.
2. Generate a **Google App Password** for Mail.
3. Set `SMTP_USER` to your Gmail address and `SMTP_PASS` to the 16-character App Password.

---

## 7. Starting the Express Server

Development mode (with `nodemon`):

```bash
npm run dev
```

Production mode:

```bash
npm start
```

---

## 8. Opening Swagger UI

Once the server is running, open:

```text
http://localhost:5000/api-docs
```

Use the **Authorize** button in Swagger UI to test protected endpoints with a `Bearer <jwt>` token.

---

## 9. Testing Customer Signup

1. `POST /api/v1/auth/signup` with `{ "email": "customer@gmail.com", "password": "SecurePass@123" }`
2. Check email for the 6-digit OTP.
3. `POST /api/v1/auth/signup/verify-otp` with `{ "email": "customer@gmail.com", "otp": "123456" }`
4. `POST /api/v1/auth/login` to receive the Customer JWT.
5. `GET /api/v1/customer/dashboard` with `Authorization: Bearer <jwt>`.

---

## 10. Testing Admin Login

1. `POST /api/v1/auth/login` with your `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. Copy the returned `challengeId`.
3. Check email for the 6-digit Admin Login OTP.
4. `POST /api/v1/auth/admin/verify-otp` with `{ "challengeId": "...", "otp": "123456" }`.
5. Use the returned Admin JWT to access `GET /api/v1/admin/dashboard`.

---

## 11. Testing Analyst Creation (Admin Module)

1. Authenticate as `ADMIN` in Swagger.
2. `POST /api/v1/admin/analysts` with:
   ```json
   {
     "name": "Rahul Sharma",
     "email": "rahul.sharma@bazaarmoney.com",
     "branchName": "Kolkata Branch"
   }
   ```
3. `GET /api/v1/admin/analysts` to view the created analyst.

---

## 12. Testing Analyst Activation & Login

1. Copy the activation token from the analyst's email.
2. (Optional) `GET /api/v1/auth/analyst/activate/validate?token=<token>`
3. `POST /api/v1/auth/analyst/activate` with `{ "token": "<token>", "password": "AnalystSecure@123", "confirmPassword": "AnalystSecure@123" }`
4. `POST /api/v1/auth/login` with the analyst's email and password.
5. `GET /api/v1/analyst/dashboard` with `Authorization: Bearer <jwt>`.

---

## 13. Running Automated Tests

Ensure `DATABASE_URL` points to your test database (e.g. `cfo_service_test`) with migrations applied, then run:

```bash
npm test
```
