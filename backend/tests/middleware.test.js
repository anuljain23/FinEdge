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
  assert.equal(missing.json.error.message, 'Route not found');
});

// a body express.json() can't accept should be a 400, not a 500
test('malformed json body returns 400', async () => {
  // the helper stringifies the body, so this is sent as "{bad" (a plain string)
  // and express.json() only accepts objects or arrays, so it rejects it
  const res = await request('/users', 'POST', '{bad');

  assert.equal(res.status, 400);
  assert.equal(res.json.error.message, 'Invalid JSON body');
});

// express.json() only allows 100kb, anything bigger should be a clear 413
test('too large body returns 413', async () => {
  const res = await request('/users', 'POST', { note: 'x'.repeat(200 * 1024) });

  assert.equal(res.status, 413);
  assert.equal(res.json.error.message, 'Request body is too large');
});

// json bodies must be utf-8, other charsets are a client mistake (415), not a crash
test('unsupported charset returns 415', async () => {
  const res = await request('/users', 'POST', {}, { 'content-type': 'application/json; charset=latin2' });

  assert.equal(res.status, 415);
});
