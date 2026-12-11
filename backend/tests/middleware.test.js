import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';

const request = useTestServer();

// health check works and an unknown url gives 404
test('health and unknown route', async () => {
  const health = await request('/health');
  assert.equal(health.json.status, 'ok');

  const missing = await request('/missing');
  assert.equal(missing.status, 404);
});

// a body express.json() can't accept should be a 400, not a 500
test('malformed json body returns 400', async () => {
  // the helper stringifies the body, so this is sent as "{bad" (a plain string)
  // and express.json() only accepts objects or arrays, so it rejects it
  const res = await request('/users', 'POST', '{bad');

  assert.equal(res.status, 400);
  assert.equal(res.json.error.message, 'Invalid JSON body');
});
