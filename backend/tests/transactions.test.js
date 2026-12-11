import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';

// Each test file uses an isolated HTTP server and temporary JSON data store.
const request = useTestServer();

// Obtain a real JWT through the public registration and login routes.
async function auth() {
  const email = 'transactions@example.com';
  assert.equal(
    (await request('/users', 'POST', { name: 'Transactions', email, password: 'longpassword' })).status, 201
  );
  const login = await request('/users/login', 'POST', { email, password: 'longpassword' });
  assert.equal(login.status, 200);
  return { authorization: `Bearer ${login.json.data.token}` };
}

// Exercise the full create → list → update → delete lifecycle.
test('transaction CRUD, validation and filtering with JWT', async () => {
  const headers = await auth();
  const income = await request('/transactions', 'POST', {
    type: 'income',
    amount: 1000,
    category: 'salary',
    date: '2026-01-01'
  }, headers);
  assert.equal(income.status, 201);
  assert.equal(income.json.data.userId !== undefined, true);
  const expense = await request('/transactions', 'POST', {
    type: 'expense',
    amount: 200,
    category: 'food',
    date: '2026-01-02'
  }, headers);
  assert.equal(expense.status, 201);

  const id = expense.json.data.id;
  assert.equal(
    (await request('/transactions?category=food', 'GET', undefined, headers)).json.data.length, 1
  );
  assert.equal((await request(`/transactions/${id}`, 'GET', undefined, headers)).status, 200);
  assert.equal(
    (await request('/transactions', 'POST', { type: 'expense', amount: -1, category: 'x', date: '2026-01-01' }, headers)).status, 400
  );
  assert.equal((await request(`/transactions/${id}`, 'PATCH', { amount: -1 }, headers)).status, 400);
  assert.equal(
    (await request(`/transactions/${id}`, 'PATCH', { amount: 300 }, headers)).json.data.amount, 300
  );
  assert.equal(
    (await request('/transactions?type=income&month=2026-01', 'GET', undefined, headers)).json.data.length, 1
  );
  assert.equal((await request(`/transactions/${id}`, 'PATCH', { id: 'other' }, headers)).status, 400);
  assert.equal((await request(`/transactions/${id}`, 'DELETE', undefined, headers)).status, 204);
  assert.equal((await request(`/transactions/${id}`, 'GET', undefined, headers)).status, 404);
  assert.equal((await request(`/transactions/${id}`, 'DELETE', undefined, headers)).status, 404);
});

test('transaction routes reject missing or invalid JWTs', async () => {
  const headers = { authorization: 'Bearer invalid' };
  assert.equal((await request('/transactions', 'GET')).status, 401);
  assert.equal((await request('/transactions', 'GET', undefined, headers)).status, 401);
});
