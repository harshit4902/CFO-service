/**
 * @swagger
 * /auth/signup:
 *   post:
 *     tags: [Authentication]
 *     summary: Customer public signup (sends email OTP)
 *     description: Public endpoint. Registers a pending customer and sends a 6-digit OTP to their email.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: John Doe }
 *               email: { type: string, format: email, example: customer@gmail.com }
 *               password: { type: string, example: SecurePass@123 }
 *     responses:
 *       200:
 *         description: OTP sent to email
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email already registered
 *
 * /auth/signup/verify-otp:
 *   post:
 *     tags: [Authentication]
 *     summary: Verify customer signup OTP
 *     description: Public endpoint. Verifies OTP and creates an ACTIVE CUSTOMER account. Does not log in automatically.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, otp]
 *             properties:
 *               email: { type: string, format: email, example: customer@gmail.com }
 *               otp: { type: string, example: "123456" }
 *     responses:
 *       201:
 *         description: Customer account created
 *       400:
 *         description: Invalid or expired OTP
 *       429:
 *         description: Too many attempts
 *
 * /auth/signup/resend-otp:
 *   post:
 *     tags: [Authentication]
 *     summary: Resend customer signup OTP
 *     description: Public endpoint. Enforces 60-second cooldown and invalidates previous OTP.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email, example: customer@gmail.com }
 *     responses:
 *       200:
 *         description: New OTP sent
 *       429:
 *         description: Cooldown active or rate limit exceeded
 *
 * /auth/login:
 *   post:
 *     tags: [Authentication]
 *     summary: Unified login for CUSTOMER, ANALYST, and ADMIN
 *     description: Public endpoint. CUSTOMER and ANALYST receive a JWT immediately. ADMIN receives a challengeId and must verify email OTP.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: John Doe }
 *               email: { type: string, format: email, example: customer@gmail.com }
 *               password: { type: string, example: SecurePass@123 }
 *     responses:
 *       200:
 *         description: Login successful or OTP challenge issued
 *       401:
 *         description: Invalid credentials
 *       403:
 *         description: Account not active
 *
 * /auth/admin/verify-otp:
 *   post:
 *     tags: [Authentication]
 *     summary: Verify admin login OTP
 *     description: Completes admin login challenge and issues admin JWT.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [challengeId, otp]
 *             properties:
 *               challengeId: { type: string, format: uuid }
 *               otp: { type: string, example: "123456" }
 *     responses:
 *       200:
 *         description: Admin login successful
 *       400:
 *         description: Invalid or expired OTP/challenge
 *
 * /auth/admin/resend-otp:
 *   post:
 *     tags: [Authentication]
 *     summary: Resend admin login OTP
 *     description: Resends OTP for an active admin login challenge (60s cooldown).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [challengeId]
 *             properties:
 *               challengeId: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: New OTP sent
 *       429:
 *         description: Cooldown active
 *
 * /auth/forgot-password:
 *   post:
 *     tags: [Authentication]
 *     summary: Request password reset OTP (CUSTOMER & ANALYST)
 *     description: Public endpoint. Always returns a generic success message.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email, example: customer@gmail.com }
 *     responses:
 *       200:
 *         description: Generic success response
 *
 * /auth/forgot-password/verify-otp:
 *   post:
 *     tags: [Authentication]
 *     summary: Verify forgot-password OTP
 *     description: Issues a short-lived, single-use resetToken on valid OTP.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, otp]
 *             properties:
 *               email: { type: string, format: email, example: customer@gmail.com }
 *               otp: { type: string, example: "123456" }
 *     responses:
 *       200:
 *         description: Reset token issued
 *       400:
 *         description: Invalid or expired OTP
 *
 * /auth/reset-password:
 *   post:
 *     tags: [Authentication]
 *     summary: Reset password using resetToken
 *     description: Updates password, consumes resetToken, and increments tokenVersion to invalidate existing JWTs.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [resetToken, newPassword, confirmPassword]
 *             properties:
 *               resetToken: { type: string }
 *               newPassword: { type: string, example: NewSecurePass@123 }
 *               confirmPassword: { type: string, example: NewSecurePass@123 }
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid or expired reset token
 *
 * /auth/analyst/activate/validate:
 *   get:
 *     tags: [Authentication]
 *     summary: Validate analyst activation token
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Token is valid
 *       400:
 *         description: Invalid or expired token
 *
 * /auth/analyst/activate:
 *   post:
 *     tags: [Authentication]
 *     summary: Activate analyst account and set password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, password, confirmPassword]
 *             properties:
 *               token: { type: string }
 *               password: { type: string, example: AnalystSecure@123 }
 *               confirmPassword: { type: string, example: AnalystSecure@123 }
 *     responses:
 *       200:
 *         description: Analyst account activated
 *       400:
 *         description: Invalid or expired token
 *
 * /auth/me:
 *   get:
 *     tags: [Authentication]
 *     summary: Get current authenticated user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user details
 *       401:
 *         description: Unauthorized
 *
 * /auth/change-password:
 *   post:
 *     tags: [Authentication]
 *     summary: Change password (CUSTOMER and ANALYST only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword, confirmPassword]
 *             properties:
 *               currentPassword: { type: string, example: OldPass@123 }
 *               newPassword: { type: string, example: NewPass@123 }
 *               confirmPassword: { type: string, example: NewPass@123 }
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Validation or current password error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (e.g., ADMIN)
 *
 * /auth/logout:
 *   post:
 *     tags: [Authentication]
 *     summary: Logout and revoke current JWT
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       401:
 *         description: Unauthorized
 *
 * /admin/analysts:
 *   post:
 *     tags: [Admin — Analyst Management]
 *     summary: Create a new Analyst (RM) account (ADMIN only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, branchName]
 *             properties:
 *               name: { type: string, example: Rahul Sharma }
 *               email: { type: string, format: email, example: rahul.sharma@bazaarmoney.com }
 *               branchName: { type: string, example: Kolkata Branch }
 *     responses:
 *       201:
 *         description: Analyst created and activation email sent
 *       400:
 *         description: Validation error (e.g. non-bazaarmoney.com email)
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (non-ADMIN)
 *       409:
 *         description: Email already exists
 *   get:
 *     tags: [Admin — Analyst Management]
 *     summary: List Analyst accounts with pagination (ADMIN only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Paginated list of analysts
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *
 * /admin/dashboard:
 *   get:
 *     tags: [Admin Dashboard]
 *     summary: Admin dashboard placeholder (ADMIN only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin dashboard response
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *
 * /analyst/dashboard:
 *   get:
 *     tags: [Analyst Dashboard]
 *     summary: Analyst dashboard placeholder (ANALYST only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Analyst dashboard response
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *
 * /customer/dashboard:
 *   get:
 *     tags: [Customer Dashboard]
 *     summary: Customer dashboard placeholder (CUSTOMER only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Customer dashboard response
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
