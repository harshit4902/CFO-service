const express = require('express');
const authController = require('./auth.controller');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { authorizeRoles } = require('../../middleware/authorize');
const { authLimiter, otpLimiter } = require('../../middleware/rateLimiter');
const {
  signupSchema,
  verifySignupOtpSchema,
  resendSignupOtpSchema,
  loginSchema,
  adminVerifyOtpSchema,
  adminResendOtpSchema,
  forgotPasswordSchema,
  forgotPasswordVerifyOtpSchema,
  resetPasswordSchema,
  changePasswordSchema,
  analystActivateValidateQuerySchema,
  analystActivateSchema,
} = require('./auth.validation');

const router = express.Router();

router.post('/signup', otpLimiter, validate(signupSchema), authController.signup);
router.post('/signup/verify-otp', otpLimiter, validate(verifySignupOtpSchema), authController.verifySignupOtp);
router.post('/signup/resend-otp', otpLimiter, validate(resendSignupOtpSchema), authController.resendSignupOtp);

router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/admin/verify-otp', otpLimiter, validate(adminVerifyOtpSchema), authController.adminVerifyOtp);
router.post('/admin/resend-otp', otpLimiter, validate(adminResendOtpSchema), authController.adminResendOtp);

router.post('/forgot-password', otpLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post(
  '/forgot-password/verify-otp',
  otpLimiter,
  validate(forgotPasswordVerifyOtpSchema),
  authController.forgotPasswordVerifyOtp
);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword);

router.get(
  '/analyst/activate/validate',
  validate(analystActivateValidateQuerySchema, 'query'),
  authController.validateAnalystActivation
);
router.post('/analyst/activate', authLimiter, validate(analystActivateSchema), authController.activateAnalyst);

router.get('/me', authenticate, authController.me);
router.post(
  '/change-password',
  authenticate,
  authorizeRoles('CUSTOMER', 'ANALYST'),
  validate(changePasswordSchema),
  authController.changePassword
);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
