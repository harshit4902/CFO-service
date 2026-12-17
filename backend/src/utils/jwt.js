const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

function signAccessToken({ userId, role, tokenVersion }) {
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      sub: userId,
      role,
      tokenVersion,
      jti,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
    }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
};
