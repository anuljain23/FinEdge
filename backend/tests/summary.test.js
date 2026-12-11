import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';

// Each test file uses an isolated HTTP server and temporary JSON data store.
const request = useTestServer();

// Check that month filters and totals use only authenticated transactions.
test('summary totals, monthly trends and filters for authenticated user', async () => {
  const email = 'summary@example.com';
  assert.equal(
    (await request('/users', 'POST', { name: 'Summary', email, password: 'longpassword' })).status, 201
  );
  const login = await request('/users/login', 'POST', { email, password: 'longpassword' });
  const headers = { authorization: `Bearer ${login.json.data.token}` };

  for (const row of [
    { type: 'income', amount: 1000, category: 'salary', date: '2026-02-01' },
    { type: 'expense', amount: 300, category: 'food', date: '2026-02-02' },
    { type: 'expense', amount: 50, category: 'food', date: '2026-01-01' }
  ]) {
    const response = await request('/transactions', 'POST', row, headers);
    assert.equal(response.status, 201);
  }

  const summary = (await request('/summary', 'GET', undefined, headers)).json.data;
  assert.equal(summary.balance, 650);
  assert.equal(summary.monthlyTrends[0].month, '2026-01');
  assert.equal(summary.monthlyTrends[1].expenses, 300);
  assert.equal(
    (await request('/summary?month=2026-02', 'GET', undefined, headers)).json.data.balance, 700
  );
  assert.equal((await request('/summary')).status, 401);
  assert.equal((await request('/summary?month=2026-13', 'GET', undefined, headers)).status, 400);
});
