import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';
const request = useTestServer();
test('health and unknown route', async () => {
  assert.equal((await request('/health')).json.status, 'ok');
  assert.equal((await request('/missing')).status, 404);
});
