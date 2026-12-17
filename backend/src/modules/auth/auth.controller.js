const authService = require('./auth.service');

async function signup(req, res, next) {
  try {
    const data = await authService.signupCustomer(req.body);
    return res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please verify to complete registration.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function verifySignupOtp(req, res, next) {
  try {
    await authService.verifyCustomerSignupOtp(req.body);
    return res.status(201).json({
      success: true,
      message: 'Email verified and customer account created successfully. Please log in.',
    });
  } catch (err) {
    return next(err);
  }
}

async function resendSignupOtp(req, res, next) {
  try {
    await authService.resendCustomerSignupOtp(req.body);
    return res.status(200).json({
      success: true,
      message: 'A new OTP has been sent to your email.',
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const data = await authService.login(req.body);
    if (data.requiresOtp) {
      return res.status(200).json({
        success: true,
        message: 'OTP sent to registered email',
        data,
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function adminVerifyOtp(req, res, next) {
  try {
    const data = await authService.verifyAdminLoginOtp(req.body);
    return res.status(200).json({
      success: true,
      message: 'Admin login successful',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function adminResendOtp(req, res, next) {
  try {
    await authService.resendAdminLoginOtp(req.body);
    return res.status(200).json({
      success: true,
      message: 'A new OTP has been sent to your registered email.',
    });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    await authService.forgotPassword(req.body);
    return res.status(200).json({
      success: true,
      message: 'If an eligible account exists for this email, a password reset OTP has been sent.',
    });
  } catch (err) {
    return next(err);
  }
}

async function forgotPasswordVerifyOtp(req, res, next) {
  try {
    const data = await authService.verifyForgotPasswordOtp(req.body);
    return res.status(200).json({
      success: true,
      message: 'OTP verified. Use the reset token to set a new password.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body);
    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. Please log in with your new password.',
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    await authService.changePassword({
      userId: req.user.id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });
    return res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please log in again.',
    });
  } catch (err) {
    return next(err);
  }
}

async function validateAnalystActivation(req, res, next) {
  try {
    const data = await authService.validateAnalystActivationToken(req.query.token);
    return res.status(200).json({
      success: true,
      message: 'Activation token is valid.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function activateAnalyst(req, res, next) {
  try {
    await authService.activateAnalyst(req.body);
    return res.status(200).json({
      success: true,
      message: 'Analyst account activated successfully. You can now log in.',
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      branchName: req.user.branchName,
      status: req.user.status,
    },
  });
}

async function logout(req, res, next) {
  try {
    await authService.logout(req.auth);
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  signup,
  verifySignupOtp,
  resendSignupOtp,
  login,
  adminVerifyOtp,
  adminResendOtp,
  forgotPassword,
  forgotPasswordVerifyOtp,
  resetPassword,
  changePassword,
  validateAnalystActivation,
  activateAnalyst,
  me,
  logout,
};
