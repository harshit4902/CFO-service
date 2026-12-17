const { AppError } = require('../utils/errors');
const env = require('../config/env');

function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const body = {
      success: false,
      message: err.message,
    };
    if (err.details) {
      body.errors = err.details;
    }
    return res.status(err.statusCode).json(body);
  }

  if (err && err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists.',
    });
  }

  if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }

  if (env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err.message);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error.',
  });
}

module.exports = errorHandler;
