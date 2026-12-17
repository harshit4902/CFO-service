const { z } = require('zod');
const { isStrongPassword } = require('../../utils/password');

const normalizedEmail = z
  .string({ required_error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .email('Invalid email address.');

const strongPassword = z
  .string({ required_error: 'Password is required.' })
  .refine(
    isStrongPassword,
    'Password must be 8-128 characters and include uppercase, lowercase, number, and special character.'
  );

const otpSchema = z
  .string({ required_error: 'OTP is required.' })
  .trim()
  .regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code.');

const signupSchema = z.object({
  name: z
    .string({ required_error: 'Name is required.' })
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100, 'Name must not exceed 100 characters.'),
  email: normalizedEmail,
  password: strongPassword,
});

const verifySignupOtpSchema = z.object({
  email: normalizedEmail,
  otp: otpSchema,
});

const resendSignupOtpSchema = z.object({
  email: normalizedEmail,
});

const loginSchema = z.object({
  email: normalizedEmail,
  password: z.string({ required_error: 'Password is required.' }).min(1, 'Password is required.'),
});

const adminVerifyOtpSchema = z.object({
  challengeId: z.string({ required_error: 'challengeId is required.' }).uuid('Invalid challengeId.'),
  otp: otpSchema,
});

const adminResendOtpSchema = z.object({
  challengeId: z.string({ required_error: 'challengeId is required.' }).uuid('Invalid challengeId.'),
});

const forgotPasswordSchema = z.object({
  email: normalizedEmail,
});

const forgotPasswordVerifyOtpSchema = z.object({
  email: normalizedEmail,
  otp: otpSchema,
});

const resetPasswordSchema = z
  .object({
    resetToken: z.string({ required_error: 'resetToken is required.' }).min(1, 'resetToken is required.'),
    newPassword: strongPassword,
    confirmPassword: z.string({ required_error: 'confirmPassword is required.' }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'currentPassword is required.' })
      .min(1, 'currentPassword is required.'),
    newPassword: strongPassword,
    confirmPassword: z.string({ required_error: 'confirmPassword is required.' }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must differ from current password.',
    path: ['newPassword'],
  });

const analystActivateValidateQuerySchema = z.object({
  token: z.string({ required_error: 'token is required.' }).min(1, 'token is required.'),
});

const analystActivateSchema = z
  .object({
    token: z.string({ required_error: 'token is required.' }).min(1, 'token is required.'),
    password: strongPassword,
    confirmPassword: z.string({ required_error: 'confirmPassword is required.' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

module.exports = {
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
};
