const test = require('node:test');
const assert = require('node:assert/strict');
const { withServer, request } = require('./test-helpers');

test('rejects missing and invalid JWTs', async () => {
  await withServer(async (baseUrl) => {
    const missing = await request(baseUrl, '/api/tasks');
    const invalid = await request(baseUrl, '/api/tasks', {
      headers: { authorization: 'Bearer invalid-token' },
    });
    assert.equal(missing.status, 401);
    assert.equal(invalid.status, 401);
  });
});

test('does not report database success when the database is unavailable', async () => {
  await withServer(async (baseUrl) => {
    const response = await request(baseUrl, '/api/health');
    assert.equal(response.status, 503);
    assert.equal(response.body.success, false);
  });
});

test('returns a safe centralized error for a database-backed request failure', async () => {
  await withServer(async (baseUrl) => {
    const response = await request(baseUrl, '/api/tasks', { headers: { authorization: `Bearer ${token()}` } });
    assert.equal(response.status, 500);
    assert.equal(response.body.message, 'Internal server error');
    assert.equal(response.body.errors.length, 0);
  });
});

function token() {
  return require('jsonwebtoken').sign({ id: 1, email: 'test@example.com' }, 'temporary-test-secret');
}
