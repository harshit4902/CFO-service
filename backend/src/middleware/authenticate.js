const prisma = require('../config/database');
const { verifyAccessToken } = require('../utils/jwt');
const { AppError } = require('../utils/errors');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Authentication required.');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError(401, 'Invalid or expired authentication token.');
    }

    if (!payload.sub || !payload.jti || typeof payload.tokenVersion !== 'number') {
      throw new AppError(401, 'Invalid authentication token.');
    }

    const revoked = await prisma.revokedToken.findUnique({
      where: { tokenId: payload.jti },
    });
    if (revoked) {
      throw new AppError(401, 'Authentication token has been revoked.');
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        branchName: true,
        tokenVersion: true,
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new AppError(401, 'Account is not active or does not exist.');
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      throw new AppError(401, 'Session is no longer valid. Please log in again.');
    }

    req.user = user;
    req.auth = {
      jti: payload.jti,
      exp: payload.exp,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authenticate;
