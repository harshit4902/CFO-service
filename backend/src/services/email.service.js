const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          }
        : undefined,
  });

  return transporter;
}

async function sendMail({ to, subject, text, html }) {
  const mailer = getTransporter();
  await mailer.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });
}

async function sendCustomerSignupOtpEmail(email, otp) {
  await sendMail({
    to: email,
    subject: 'CFO-Service: Verify your email address',
    text: `Your CFO-Service signup verification OTP is: ${otp}. It expires in 5 minutes.`,
    html: `<p>Welcome to <strong>CFO-Service</strong>.</p><p>Your signup verification OTP is: <strong>${otp}</strong></p><p>This code expires in 5 minutes. Do not share it with anyone.</p>`,
  });
}

async function sendAdminLoginOtpEmail(email, otp) {
  await sendMail({
    to: email,
    subject: 'CFO-Service: Admin Login OTP',
    text: `Your CFO-Service admin login OTP is: ${otp}. It expires in 5 minutes.`,
    html: `<p><strong>CFO-Service Admin Login</strong></p><p>Your verification OTP is: <strong>${otp}</strong></p><p>This code expires in 5 minutes.</p>`,
  });
}

async function sendForgotPasswordOtpEmail(email, otp) {
  await sendMail({
    to: email,
    subject: 'CFO-Service: Password Reset OTP',
    text: `Your CFO-Service password reset OTP is: ${otp}. It expires in 5 minutes.`,
    html: `<p><strong>CFO-Service Password Reset</strong></p><p>Your OTP is: <strong>${otp}</strong></p><p>This code expires in 5 minutes. If you did not request this, please ignore this email.</p>`,
  });
}

async function sendAnalystActivationEmail({ email, name, branchName, activationToken }) {
  const frontendUrl = env.CORS_ORIGIN.replace(/\/+$/, '');
  const activationLink = `${frontendUrl}/analyst/activate?token=${activationToken}`;
  await sendMail({
    to: email,
    subject: 'CFO-Service: Activate your Analyst (RM) account',
    text: `Hello ${name},\n\nAn Analyst account has been created for you at ${branchName}.\nUse this activation token: ${activationToken}\nOr validate via: ${activationLink}\n\nThis token expires in 24 hours.`,
    html: `<p>Hello <strong>${name}</strong>,</p><p>An Analyst (RM) account has been created for you at <strong>${branchName}</strong>.</p><p>Use the following activation token to set your password:</p><p><code>${activationToken}</code></p><p>Activation link: <a href="${activationLink}">${activationLink}</a></p><p>This token expires in 24 hours.</p>`,
  });
}

module.exports = {
  sendCustomerSignupOtpEmail,
  sendAdminLoginOtpEmail,
  sendForgotPasswordOtpEmail,
  sendAnalystActivationEmail,
};
