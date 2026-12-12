import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { useTestServer } from './support/server.js';
import { createSession } from './support/auth.js';

const request = useTestServer();

const salary = {
  type: 'income',
  amount: 2000,
  category: 'Salary',
  date: '2026-04-01'
};

const groceries = {
  type: 'expense',
  amount: 125,
  category: 'Groceries',
  date: '2026-04-03'
};

test('transaction and summary routes require a valid JWT', async () => {
  const paths = [
    '/transactions',
    '/transactions/unknown',
    '/summary',
    '/summary/categories',
    '/summary/trends'
  ];

  for (const path of paths) {
    assert.equal((await request(path)).status, 401, path);
    assert.equal(
      (await request(path, 'GET', undefined, { authorization: 'Bearer invalid-token' })).status,
      401,
      path
    );
  }

  assert.equal((await request('/transactions', 'POST', salary)).status, 401);
  assert.equal((await request('/transactions/unknown', 'PATCH', { amount: 12 })).status, 401);
  assert.equal((await request('/transactions/unknown', 'DELETE')).status, 401);

  const expired = jwt.sign({}, 'test-secret', {
    subject: 'expired-user',
    expiresIn: -10
  });
  assert.equal(
    (await request('/summary', 'GET', undefined, { authorization: 'Bearer ' + expired })).status,
    401
  );
});

test('users only see, update, delete and summarize their own transactions', async () => {
  const alice = await createSession(request, 'alice');
  const bob = await createSession(request, 'bob');

  const aliceIncome = await request('/transactions', 'POST', salary, alice.headers);
  const bobExpense = await request('/transactions', 'POST', groceries, bob.headers);

  assert.equal(aliceIncome.status, 201);
  assert.equal(bobExpense.status, 201);
  assert.equal(aliceIncome.json.data.userId, alice.user.id);
  assert.equal(bobExpense.json.data.userId, bob.user.id);

  const aliceId = aliceIncome.json.data.id;
  const bobId = bobExpense.json.data.id;

  const aliceList = await request('/transactions', 'GET', undefined, alice.headers);
  const bobList = await request('/transactions', 'GET', undefined, bob.headers);

  assert.deepEqual(aliceList.json.data.map((row) => row.id), [aliceId]);
  assert.deepEqual(bobList.json.data.map((row) => row.id), [bobId]);

  const aliceSummary = (await request('/summary', 'GET', undefined, alice.headers)).json.data;
  const bobSummary = (await request('/summary', 'GET', undefined, bob.headers)).json.data;

  assert.equal(aliceSummary.income, 2000);
  assert.equal(aliceSummary.expenses, 0);
  assert.equal(aliceSummary.balance, 2000);
  assert.equal(aliceSummary.transactionCount, 1);
  assert.equal(bobSummary.income, 0);
  assert.equal(bobSummary.expenses, 125);
  assert.equal(bobSummary.balance, -125);
  assert.equal(bobSummary.transactionCount, 1);

  const aliceCategories = await request('/summary/categories', 'GET', undefined, alice.headers);
  const bobCategories = await request('/summary/categories', 'GET', undefined, bob.headers);
  assert.deepEqual(aliceCategories.json.data.map((item) => item.category), ['Salary']);
  assert.deepEqual(bobCategories.json.data.map((item) => item.category), ['Groceries']);

  const aliceTrends = await request('/summary/trends', 'GET', undefined, alice.headers);
  const bobTrends = await request('/summary/trends', 'GET', undefined, bob.headers);
  assert.equal(aliceTrends.json.data[0].income, 2000);
  assert.equal(bobTrends.json.data[0].expenses, 125);

  // Unknown and foreign IDs deliberately use the same 404 response.
  for (const id of [bobId, 'missing-id']) {
    assert.equal((await request('/transactions/' + id, 'GET', undefined, alice.headers)).status, 404);
    assert.equal((await request('/transactions/' + id, 'PATCH', { amount: 999 }, alice.headers)).status, 404);
    assert.equal((await request('/transactions/' + id, 'DELETE', undefined, alice.headers)).status, 404);
  }

  const bobStillOwnsIt = await request('/transactions/' + bobId, 'GET', undefined, bob.headers);
  assert.equal(bobStillOwnsIt.status, 200);
  assert.equal(bobStillOwnsIt.json.data.amount, 125);

  // Owner can update and remove their own records.
  assert.equal(
    (await request('/transactions/' + aliceId, 'PATCH', { amount: 2200 }, alice.headers)).json.data.amount,
    2200
  );
  assert.equal((await request('/transactions/' + aliceId, 'DELETE', undefined, alice.headers)).status, 204);
  assert.equal((await request('/summary', 'GET', undefined, alice.headers)).json.data.transactionCount, 0);
  assert.equal((await request('/summary', 'GET', undefined, bob.headers)).json.data.transactionCount, 1);
});

test('clients cannot forge or modify transaction ownership', async () => {
  const alice = await createSession(request, 'owner');
  const bob = await createSession(request, 'forged');

  for (const invalid of [
    { ...salary, userId: bob.user.id },
    { ...salary, id: 'chosen-id' },
    { ...salary, createdAt: '2026-01-01' },
    { ...salary, note: 42 },
    { ...salary, date: '2026-02-30' },
    { ...salary, amount: Infinity }
  ]) {
    assert.equal(
      (await request('/transactions', 'POST', invalid, alice.headers)).status,
      400
    );
  }

  const created = await request('/transactions', 'POST', salary, alice.headers);
  const id = created.json.data.id;

  for (const changes of [
    {},
    { userId: bob.user.id },
    { id: 'changed-id' },
    { createdAt: '2026-01-01' },
    { amount: -5 },
    { date: '2026-02-30' },
    { note: 7 }
  ]) {
    assert.equal(
      (await request('/transactions/' + id, 'PATCH', changes, alice.headers)).status,
      400
    );
  }

  const unchanged = await request('/transactions/' + id, 'GET', undefined, alice.headers);
  assert.equal(unchanged.json.data.amount, salary.amount);
  assert.equal(unchanged.json.data.userId, alice.user.id);
  assert.equal(unchanged.json.data.id, id);
});

test('old unowned transactions are never visible to a signed-in user', async () => {
  const { headers } = await createSession(request, 'legacy');
  const { transactionModel } = await import('../src/models/transactionModel.js');

  await transactionModel.update((rows) => {
    rows.push({
      id: 'old-unowned-id',
      type: 'income',
      amount: 5000,
      category: 'Legacy',
      date: '2026-01-01'
    });
  });

  assert.equal((await request('/transactions', 'GET', undefined, headers)).json.data.length, 0);
  assert.equal((await request('/transactions/old-unowned-id', 'GET', undefined, headers)).status, 404);
  assert.equal((await request('/summary', 'GET', undefined, headers)).json.data.balance, 0);
});
