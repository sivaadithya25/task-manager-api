const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { withServer, request } = require('./test-helpers');
const { pool } = require('../config/db');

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

test('returns the database timestamp when PostgreSQL is available', async () => {
  const originalQuery = pool.query;
  const time = '2026-12-04T00:00:00.000Z';
  pool.query = async (sql) => {
    assert.equal(sql, 'SELECT NOW()');
    return { rows: [{ now: time }] };
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await request(baseUrl, '/test-db');
      assert.equal(response.status, 200);
      assert.deepEqual(response.body, {
        success: true,
        message: 'PostgreSQL Connected Successfully!',
        time,
      });
    });
  } finally {
    pool.query = originalQuery;
  }
});

test('returns a credential-safe error when PostgreSQL is unavailable', async () => {
  const originalQuery = pool.query;
  pool.query = async () => {
    throw new Error('postgres://user:password@database.example/taskmanager');
  };

  try {
    await withServer(async (baseUrl) => {
      const response = await request(baseUrl, '/test-db');
      assert.equal(response.status, 503);
      assert.deepEqual(response.body, {
        success: false,
        message: 'PostgreSQL Connection Failed',
      });
      assert.equal(JSON.stringify(response.body).includes('password'), false);
    });
  } finally {
    pool.query = originalQuery;
  }
});

test('allows only configured origins for browser requests', async () => {
  await withServer(async (baseUrl) => {
    const allowed = await fetch(`${baseUrl}/api/tasks`, {
      method: 'OPTIONS',
      headers: {
        origin: 'https://frontend.example',
        'access-control-request-method': 'GET',
        'access-control-request-headers': 'authorization,content-type',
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
    assert.match(allowed.headers.get('access-control-allow-headers'), /authorization/i);
    assert.match(allowed.headers.get('access-control-allow-headers'), /content-type/i);
    assert.equal(rejected.headers.get('access-control-allow-origin'), null);

    const clientUrl = await fetch(`${baseUrl}/api/tasks`, {
      method: 'OPTIONS',
      headers: {
        origin: 'https://client.example',
        'access-control-request-method': 'GET',
      },
    });
    assert.equal(clientUrl.headers.get('access-control-allow-origin'), 'https://client.example');

    const local = await fetch(`${baseUrl}/api/tasks`, {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'GET',
      },
    });
    assert.equal(local.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  });
});
