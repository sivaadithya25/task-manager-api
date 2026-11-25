const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { withServer, request } = require('./test-helpers');

const token = jwt.sign({ id: 1, email: 'test@example.com' }, 'temporary-test-secret');
const auth = { authorization: `Bearer ${token}` };

test('rejects invalid task status and task IDs', async () => {
  await withServer(async (baseUrl) => {
    const invalidStatus = await request(baseUrl, '/api/tasks', {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Test', status: 'done' }),
    });
    const invalidId = await request(baseUrl, '/api/tasks/not-an-id', { headers: auth });
    assert.equal(invalidStatus.status, 400);
    assert.equal(invalidId.status, 400);
  });
});

test('returns 404 for unknown routes', async () => {
  await withServer(async (baseUrl) => {
    const response = await request(baseUrl, '/api/unknown-route');
    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
  });
});

test('allows only configured origins for browser requests', async () => {
  await withServer(async (baseUrl) => {
    const allowed = await fetch(`${baseUrl}/api/tasks`, {
      method: 'OPTIONS',
      headers: {
        origin: 'https://frontend.example',
        'access-control-request-method': 'GET',
      },
    });
    const rejected = await fetch(`${baseUrl}/api/tasks`, {
      method: 'OPTIONS',
      headers: {
        origin: 'https://unexpected.example',
        'access-control-request-method': 'GET',
      },
    });

    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://frontend.example');
    assert.equal(rejected.headers.get('access-control-allow-origin'), null);
  });
});
