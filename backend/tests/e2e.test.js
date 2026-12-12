import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { useTestServer } from './support/server.js';

const request = useTestServer();

// This is a real HTTP journey through the Express app, JWT middleware,
// controllers, services, and temporary JSON persistence. No API is mocked.
test('end-to-end: registration, login, transactions, summary and analytics', async () => {
  const health = await request('/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'ok');

  // Registration and login exercise real password hashing and JWT issuance.
  const email = 'journey-' + randomUUID() + '@example.com';
  const password = 'integration-password-123';
  const registration = await request('/users', 'POST', {
    name: 'Journey User',
    email,
    password
  });

  assert.equal(registration.status, 201);
  assert.equal(registration.json.data.email, email);
  assert.equal(registration.json.data.passwordHash, undefined);

  const duplicate = await request('/users', 'POST', {
    name: 'Journey User',
    email,
    password
  });
  assert.equal(duplicate.status, 409);

  const badLogin = await request('/users/login', 'POST', {
    email,
    password: 'incorrect-password'
  });
  assert.equal(badLogin.status, 401);

  const login = await request('/users/login', 'POST', { email, password });
  assert.equal(login.status, 200);
  const { token, user } = login.json.data;
  assert.equal(typeof token, 'string');
  assert.equal(user.id, registration.json.data.id);

  const headers = { authorization: 'Bearer ' + token };
  const profile = await request('/users/me', 'GET', undefined, headers);
  assert.equal(profile.status, 200);
  assert.equal(profile.json.data.id, user.id);

  // Preferences and monthly budgets are part of the same authenticated journey.
  assert.equal(profile.json.data.preferences.currency, 'INR');
  const preferences = await request('/users/me/preferences', 'PATCH', { currency: 'USD' }, headers);
  assert.equal(preferences.status, 200);
  assert.equal(preferences.json.data.preferences.currency, 'USD');

  const januaryBudget = await request('/budgets', 'POST', {
    month: '2026-01', monthlyGoal: 600, savingsTarget: 2000
  }, headers);
  assert.equal(januaryBudget.status, 201);
  assert.equal(januaryBudget.json.meta.currency, 'USD');
  assert.equal((await request('/budgets', 'POST', {
    month: '2026-02', monthlyGoal: 250, savingsTarget: 500
  }, headers)).status, 201);

  // Protected resources must reject anonymous requests.
  assert.equal((await request('/transactions')).status, 401);
  assert.equal((await request('/summary')).status, 401);
  assert.equal((await request('/budgets')).status, 401);
  assert.equal((await request('/users/me/preferences', 'PATCH', { currency: 'EUR' })).status, 401);

  // Seed two months of income and expense data to exercise CRUD, filters,
  // savings rate, category shares, and month-over-month trend calculations.
  const entries = [
    { type: 'income', amount: 3000, category: 'Salary', date: '2026-01-05' },
    { type: 'expense', amount: 400, category: 'Food', date: '2026-01-06' },
    { type: 'expense', amount: 200, category: 'Food', date: '2026-02-10' },
    { type: 'income', amount: 1000, category: 'Freelance', date: '2026-02-11' }
  ];

  const ids = [];
  for (const entry of entries) {
    const created = await request('/transactions', 'POST', entry, headers);
    assert.equal(created.status, 201);
    assert.equal(created.json.data.userId, user.id);
    assert.equal(created.json.data.amount, entry.amount);
    ids.push(created.json.data.id);
  }

  const all = await request('/transactions', 'GET', undefined, headers);
  assert.equal(all.status, 200);
  assert.deepEqual(new Set(all.json.data.map((row) => row.id)), new Set(ids));

  const single = await request('/transactions/' + ids[1], 'GET', undefined, headers);
  assert.equal(single.status, 200);
  assert.equal(single.json.data.category, 'Food');

  const updated = await request(
    '/transactions/' + ids[1],
    'PATCH',
    { amount: 500, note: 'Weekly groceries' },
    headers
  );
  assert.equal(updated.status, 200);
  assert.equal(updated.json.data.amount, 500);
  assert.equal(updated.json.data.note, 'Weekly groceries');

  const filtered = await request(
    '/transactions?type=expense&category=food&month=2026-01',
    'GET',
    undefined,
    headers
  );
  assert.equal(filtered.status, 200);
  assert.deepEqual(filtered.json.data.map((row) => row.id), [ids[1]]);

  // Assert exact totals so an incorrectly scoped or stale summary fails.
  const summary = await request('/summary', 'GET', undefined, headers);
  assert.equal(summary.status, 200);
  assert.equal(summary.json.data.income, 4000);
  assert.equal(summary.json.data.expenses, 700);
  assert.equal(summary.json.data.balance, 3300);
  assert.equal(summary.json.data.transactionCount, 4);
  assert.equal(summary.json.data.savingsRate, 82.5);
  assert.equal(summary.json.data.currency, 'USD');
  assert.equal(summary.json.meta.currency, 'USD');
  assert.equal(summary.json.data.budgetOverview.length, 2);
  assert.equal(summary.json.data.budgetOverview[0].remainingBudget, 100);

  const january = await request('/summary?month=2026-01', 'GET', undefined, headers);
  assert.equal(january.status, 200);
  assert.equal(january.json.data.income, 3000);
  assert.equal(january.json.data.expenses, 500);
  assert.equal(january.json.data.balance, 2500);
  assert.equal(january.json.data.transactionCount, 2);
  assert.equal(january.json.data.budget.actualSavings, 2500);
  assert.equal(january.json.data.budget.savingsTargetMet, true);
  assert.equal(january.json.data.budget.budgetUsedPercent, 83.33);

  // The category endpoint groups both Food expenses across two months.
  const categories = await request('/summary/categories', 'GET', undefined, headers);
  assert.equal(categories.status, 200);
  assert.deepEqual(
    categories.json.data.find((item) => item.category === 'Food'),
    { category: 'Food', type: 'expense', total: 700, count: 2, share: 100 }
  );

  // February expenses are 60% below January after the PATCH above.
  const trends = await request('/summary/trends', 'GET', undefined, headers);
  assert.equal(trends.status, 200);
  assert.deepEqual(trends.json.data.map((row) => row.month), ['2026-01', '2026-02']);
  assert.equal(trends.json.data[0].balance, 2500);
  assert.equal(trends.json.data[1].balance, 800);
  assert.equal(trends.json.data[1].expenseChangePercent, -60);
  assert.equal(trends.json.data[0].budget.remainingBudget, 100);
  assert.equal(trends.json.data[1].budget.remainingBudget, 50);

  // A second user's account cannot see or change the first user's data.
  const secondEmail = 'other-' + randomUUID() + '@example.com';
  assert.equal((await request('/users', 'POST', {
    name: 'Second User',
    email: secondEmail,
    password
  })).status, 201);
  const secondLogin = await request('/users/login', 'POST', {
    email: secondEmail,
    password
  });
  assert.equal(secondLogin.status, 200);
  const otherHeaders = {
    authorization: 'Bearer ' + secondLogin.json.data.token
  };

  assert.equal((await request('/budgets', 'GET', undefined, otherHeaders)).json.data.length, 0);
  assert.equal((await request('/budgets/2026-01', 'GET', undefined, otherHeaders)).status, 404);
  assert.equal((await request('/summary', 'GET', undefined, otherHeaders)).json.data.currency, 'INR');
  assert.deepEqual(
    (await request('/transactions', 'GET', undefined, otherHeaders)).json.data,
    []
  );
  assert.equal(
    (await request('/summary', 'GET', undefined, otherHeaders)).json.data.balance,
    0
  );
  assert.deepEqual(
    (await request('/summary/categories', 'GET', undefined, otherHeaders)).json.data,
    []
  );
  assert.deepEqual(
    (await request('/summary/trends', 'GET', undefined, otherHeaders)).json.data,
    []
  );

  assert.equal(
    (await request('/transactions/' + ids[0], 'GET', undefined, otherHeaders)).status,
    404
  );
  assert.equal(
    (await request('/transactions/' + ids[0], 'PATCH', { amount: 1 }, otherHeaders)).status,
    404
  );
  assert.equal(
    (await request('/transactions/' + ids[0], 'DELETE', undefined, otherHeaders)).status,
    404
  );

  // Deletion must affect both the transaction list and aggregate reports.
  const deleted = await request('/transactions/' + ids[2], 'DELETE', undefined, headers);
  assert.equal(deleted.status, 204);
  assert.equal(
    (await request('/transactions/' + ids[2], 'GET', undefined, headers)).status,
    404
  );

  const afterDeletion = await request('/summary', 'GET', undefined, headers);
  assert.equal(afterDeletion.json.data.expenses, 500);
  assert.equal(afterDeletion.json.data.balance, 3500);
  assert.equal(afterDeletion.json.data.transactionCount, 3);
  assert.equal(afterDeletion.json.data.budgetOverview[1].remainingBudget, 250);

  const remainingTrends = await request('/summary/trends', 'GET', undefined, headers);
  assert.equal(remainingTrends.json.data[1].expenses, 0);
  assert.equal(remainingTrends.json.data[1].expenseChangePercent, -100);

  const otherSummary = await request('/summary', 'GET', undefined, otherHeaders);
  assert.equal(otherSummary.json.data.transactionCount, 0);
});
