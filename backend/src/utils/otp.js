const crypto = require('crypto');

const OTP_EXPIRY_MINUTES = 5;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

/**
 * Generates a cryptographically secure 6-digit numeric OTP.
 */
function generateOtp() {
  const num = crypto.randomInt(0, 1000000);
  return String(num).padStart(6, '0');
}

/**
 * Generates a cryptographically secure random token (hex).
 */
function generateSecureToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Hashes an OTP or token using SHA-256.
 */
function hashValue(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

/**
 * Constant-time comparison between a plain value and a stored SHA-256 hash.
 */
function verifyHashedValue(plain, storedHash) {
  if (!plain || !storedHash) return false;
  const computed = hashValue(plain);
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getOtpExpiryDate() {
  return new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
}

function isCooldownActive(lastSentAt) {
  if (!lastSentAt) return false;
  const elapsedMs = Date.now() - new Date(lastSentAt).getTime();
  return elapsedMs < OTP_RESEND_COOLDOWN_SECONDS * 1000;
}

module.exports = {
  OTP_EXPIRY_MINUTES,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  generateOtp,
  generateSecureToken,
  hashValue,
  verifyHashedValue,
  getOtpExpiryDate,
  isCooldownActive,
};
