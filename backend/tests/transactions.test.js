import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';
import { createSession } from './support/auth.js';

const request = useTestServer();

test('transaction CRUD, validation and filtering', async () => {
  const { headers } = await createSession(request, 'crud');

  const income = await request(
    '/transactions',
    'POST',
    { type: 'income', amount: 1000, category: 'salary', date: '2026-01-01' },
    headers
  );
  assert.equal(income.status, 201);

  const expense = await request(
    '/transactions',
    'POST',
    { type: 'expense', amount: 200, category: 'food', date: '2026-01-02' },
    headers
  );
  assert.equal(expense.status, 201);

  const id = expense.json.data.id;

  assert.equal((await request('/transactions?category=food', 'GET', undefined, headers)).json.data.length, 1);
  assert.equal((await request('/transactions/' + id, 'GET', undefined, headers)).status, 200);
  assert.equal((await request('/transactions', 'POST', {
    type: 'expense', amount: -1, category: 'x', date: '2026-01-01'
  }, headers)).status, 400);

  assert.equal((await request('/transactions/' + id, 'PATCH', { amount: -1 }, headers)).status, 400);
  assert.equal((await request('/transactions/' + id, 'PATCH', { amount: 300 }, headers)).json.data.amount, 300);

  const filtered = await request('/transactions?type=income&month=2026-01', 'GET', undefined, headers);
  assert.equal(filtered.json.data.length, 1);

  assert.equal((await request('/transactions/' + id, 'PATCH', { id: 'other' }, headers)).status, 400);
  assert.equal((await request('/transactions/' + id, 'DELETE', undefined, headers)).status, 204);
  assert.equal((await request('/transactions/' + id, 'GET', undefined, headers)).status, 404);
  assert.equal((await request('/transactions/' + id, 'DELETE', undefined, headers)).status, 404);
});
