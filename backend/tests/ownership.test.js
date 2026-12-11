import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';

// Each test file uses an isolated HTTP server and temporary JSON data store.
const request = useTestServer();

// Create separate accounts to verify that the JWT owner is enforced.
async function user(label) {
  const email = `${label}@example.com`;
  const registered = await request('/users', 'POST', { name: label, email, password: 'longpassword' });
  assert.equal(registered.status, 201);
  const login = await request('/users/login', 'POST', { email, password: 'longpassword' });
  assert.equal(login.status, 200);
  return {
    id: registered.json.data.id,
    headers: {
      authorization: `Bearer ${login.json.data.token}`
    }
  };
}
function transaction(type, amount, date = '2026-12-12') {
  return { type, amount, category: 'food', date };
}

// A user's transaction IDs must be unusable by a different authenticated user.
test('two users have isolated transactions and summaries across CRUD', async () => {
  const a = await user('owner-a');
  const b = await user('owner-b');
  const empty = (await request('/summary', 'GET', undefined, b.headers)).json.data;

  assert.deepEqual(empty, {
    income: 0,
    expenses: 0,
    balance: 0,
    transactionCount: 0,
    monthlyTrends: []
  });
  const createdA = await request('/transactions', 'POST', transaction('income', 1000), a.headers);
  const createdB = await request('/transactions', 'POST', transaction('expense', 200), b.headers);
  assert.equal(createdA.status, 201);
  assert.equal(createdB.status, 201);
  assert.equal(createdA.json.data.userId, a.id);
  assert.equal(createdB.json.data.userId, b.id);
  const idA = createdA.json.data.id;
  const idB = createdB.json.data.id;
  assert.deepEqual((await request('/transactions', 'GET', undefined, a.headers)).json.data.map(x => x.id), [idA]);
  assert.deepEqual((await request('/transactions', 'GET', undefined, b.headers)).json.data.map(x => x.id), [idB]);
  assert.equal((await request(`/transactions/${idA}`, 'GET', undefined, b.headers)).status, 404);
  assert.equal((await request(`/transactions/${idA}`, 'PATCH', { amount: 99 }, b.headers)).status, 404);
  assert.equal((await request(`/transactions/${idA}`, 'DELETE', undefined, b.headers)).status, 404);
  assert.equal(
    (await request(`/transactions/${idA}`, 'GET', undefined, a.headers)).json.data.amount, 1000
  );
  assert.equal((await request('/summary', 'GET', undefined, a.headers)).json.data.balance, 1000);
  assert.equal((await request('/summary', 'GET', undefined, b.headers)).json.data.balance, -200);
  assert.equal(
    (await request(`/transactions/${idA}`, 'PATCH', { amount: 900 }, a.headers)).status, 200
  );
  assert.equal((await request('/summary', 'GET', undefined, a.headers)).json.data.balance, 900);
  assert.equal((await request(`/transactions/${idA}`, 'DELETE', undefined, a.headers)).status, 204);
  assert.equal((await request('/summary', 'GET', undefined, a.headers)).json.data.balance, 0);
  assert.equal((await request('/summary', 'GET', undefined, b.headers)).json.data.balance, -200);
});

// Reject attempts to forge ownership or modify server-managed fields.
test('reject forged ownership, invalid fields, filters, and unauthenticated requests', async () => {
  const a = await user('security-a');
  const b = await user('security-b');
  const good = transaction('expense', 50);
  for (const path of ['/transactions', '/summary', '/transactions/missing']) {
    assert.equal((await request(path)).status, 401);
    assert.equal(
      (await request(path, 'GET', undefined, { authorization: 'Bearer invalid' })).status, 401
    );
  }
  assert.equal((await request('/transactions', 'POST', good)).status, 401);
  assert.equal(
    (await request('/transactions', 'POST', { ...good, userId: b.id }, a.headers)).status, 400
  );
  assert.equal(
    (await request('/transactions', 'POST', { ...good, id: 'forged' }, a.headers)).status, 400
  );
  assert.equal((await request('/transactions', 'POST', { ...good, note: 5 }, a.headers)).status, 400);
  assert.equal(
    (await request('/transactions', 'POST', { ...good, date: '2026-02-30' }, a.headers)).status, 400
  );
  assert.equal((await request('/transactions', 'POST', { ...good, amount: 0 }, a.headers)).status, 400);
  assert.equal(
    (await request('/transactions', 'POST', { ...good, category: ' ' }, a.headers)).status, 400
  );
  for (const path of ['/transactions?month=2026-13', '/summary?type=other', '/transactions?unexpected=1']) {
    assert.equal((await request(path, 'GET', undefined, a.headers)).status, 400);
  }
  const created = await request('/transactions', 'POST', good, a.headers);
  assert.equal(created.status, 201);
  const id = created.json.data.id;
  assert.equal(
    (await request(`/transactions/${id}`, 'PATCH', { userId: b.id }, a.headers)).status, 400
  );
  assert.equal(
    (await request(`/transactions/${id}`, 'PATCH', { category: ' ' }, a.headers)).status, 400
  );
  assert.equal((await request(`/transactions/${id}`, 'PATCH', { note: 4 }, a.headers)).status, 400);
  assert.equal((await request(`/transactions/${id}`, 'PATCH', {}, a.headers)).status, 400);
  assert.equal(
    (await request(`/transactions/${id}`, 'PATCH', { note: 'Updated', category: ' Food ' }, a.headers)).status, 200
  );
  assert.equal(
    (await request(`/transactions/${id}`, 'GET', undefined, a.headers)).json.data.category, 'Food'
  );
  assert.equal(
    (await request('/summary?category=Food', 'GET', undefined, a.headers)).json.data.expenses, 50
  );
  assert.equal((await request('/summary', 'GET', undefined, b.headers)).json.data.transactionCount, 0);
});
