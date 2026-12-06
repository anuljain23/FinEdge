import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';
const request = useTestServer();
test('user registration and duplicate rejection', async () => {
  const payload = { name: 'Test User', email: 'test@example.com', password: 'securepass123' };
  const created = await request('/users', 'POST', payload);
  assert.equal(created.status, 201);
  assert.equal(created.json.data.passwordHash, undefined);
  assert.equal((await request('/users', 'POST', payload)).status, 409);
  assert.equal((await request('/users', 'POST', { name: 'A' })).status, 400);
});
