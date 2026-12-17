const swaggerJsdoc = require('swagger-jsdoc');
const env = require('./env');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'CFO-Service Phase 1 API',
      version: '1.0.0',
      description:
        'Backend authentication and role-based access control API for CFO-Service (ADMIN, ANALYST, CUSTOMER).',
    },
    servers: [
      {
        url: `${env.APP_BASE_URL}/api/v1`,
        description: 'API v1',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
          },
        },
      },
    },
    tags: [
      { name: 'Authentication', description: 'Signup, login, OTP, password management, and activation' },
      { name: 'Admin — Analyst Management', description: 'Admin-only analyst creation and listing' },
      { name: 'Admin Dashboard', description: 'Admin-protected dashboard endpoints' },
      { name: 'Analyst Dashboard', description: 'Analyst-protected dashboard endpoints' },
      { name: 'Customer Dashboard', description: 'Customer-protected dashboard endpoints' },
    ],
  },
  apis: ['./src/docs/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
