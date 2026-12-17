const bcrypt = require('bcrypt');

const BCRYPT_ROUNDS = 12;

/**
 * Validates password strength: min 8 chars, uppercase, lowercase, digit, special char.
 */
function isStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return false;
  }
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  return hasUpper && hasLower && hasDigit && hasSpecial;
}

async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

async function verifyPassword(password, hash) {
  if (!password || !hash) return false;
  return bcrypt.compare(password, hash);
}

module.exports = {
  isStrongPassword,
  hashPassword,
  verifyPassword,
};
