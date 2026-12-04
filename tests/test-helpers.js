process.env.JWT_SECRET = 'temporary-test-secret';
process.env.DB_USER = 'test';
process.env.DB_HOST = '127.0.0.1';
process.env.DB_NAME = 'taskmanager';
process.env.DB_PASSWORD = 'test';
process.env.DB_PORT = '1';
process.env.CLIENT_URL = 'https://client.example';
process.env.CORS_ORIGIN = 'http://localhost:5173,https://frontend.example';

const app = require('../server');

async function withServer(callback) {
  const server = app.listen(0);
  try {
    const { port } = server.address();
    return await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function request(baseUrl, path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  return { status: response.status, body: await response.json() };
}

module.exports = { withServer, request };
