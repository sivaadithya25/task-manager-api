const test = require('node:test');
const assert = require('node:assert/strict');
const { withServer, request } = require('./test-helpers');

test('rejects invalid registration input', async () => {
  await withServer(async (baseUrl) => {
    const response = await request(baseUrl, '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: '', email: 'invalid', password: 'short' }),
    });
    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });
});

test('rejects malformed JSON', async () => {
  await withServer(async (baseUrl) => {
    const response = await request(baseUrl, '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{invalid',
    });
    assert.equal(response.status, 400);
    assert.equal(response.body.message, 'Invalid JSON request body');
  });
});
