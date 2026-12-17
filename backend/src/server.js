const env = require('./config/env');
const app = require('./app');

const server = app.listen(env.PORT, () => {
  console.log(`CFO-Service server running on port ${env.PORT} (${env.NODE_ENV})`);
  console.log(`Swagger UI available at ${env.APP_BASE_URL}/api-docs`);
});

module.exports = server;
