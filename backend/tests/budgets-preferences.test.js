import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';

const request = useTestServer();

async function registerAndLogin(email) {
  const created = await request('/users', 'POST', {
    name: 'Budget Tester',
    email,
    password: 'securepass123'
  });
  assert.equal(created.status, 201);

  const login = await request('/users/login', 'POST', {
    email,
    password: 'securepass123'
  });
  assert.equal(login.status, 200);
  return { authorization: `Bearer ${login.json.data.token}` };
}

test('budget lifecycle and user isolation', async () => {
  const alice = await registerAndLogin('budget-alice@example.com');
  const bob = await registerAndLogin('budget-bob@example.com');
  const input = { month: '2026-12', monthlyGoal: 40000, savingsTarget: 10000 };

  assert.equal((await request('/budgets')).status, 401);
  assert.equal((await request('/budgets', 'POST', input)).status, 401);

  const created = await request('/budgets', 'POST', input, alice);
  assert.equal(created.status, 201);
  assert.equal(created.json.data.month, input.month);
  assert.equal(created.json.data.monthlyGoal, 40000);

  const duplicate = await request('/budgets', 'POST', input, alice);
  assert.equal(duplicate.status, 409);

  const listed = await request('/budgets', 'GET', undefined, alice);
  assert.equal(listed.status, 200);
  assert.equal(listed.json.data.length, 1);

  assert.equal((await request('/budgets/2026-12', 'GET', undefined, bob)).status, 404);
  assert.deepEqual((await request('/budgets', 'GET', undefined, bob)).json.data, []);
  assert.equal((await request('/budgets/2026-12', 'PUT', input, bob)).status, 404);

  const updated = await request('/budgets/2026-12', 'PUT', {
    month: '2026-12', monthlyGoal: 50000, savingsTarget: 12000
  }, alice);
  assert.equal(updated.status, 200);
  assert.equal(updated.json.data.savingsTarget, 12000);
  assert.equal((await request('/budgets/2026-12', 'GET', undefined, alice)).json.data.monthlyGoal, 50000);

  assert.equal((await request('/budgets/2026-13', 'GET', undefined, alice)).status, 400);
  assert.equal((await request('/budgets/2026-12', 'PUT', { ...input, month: '2026-11' }, alice)).status, 400);
});

test('budget rejects malformed, negative and forged-owner inputs', async () => {
  const auth = await registerAndLogin('budget-validation@example.com');
  const valid = { month: '2026-01', monthlyGoal: 0, savingsTarget: 0 };

  for (const input of [
    { ...valid, month: '2026-00' },
    { ...valid, monthlyGoal: -1 },
    { ...valid, savingsTarget: '100' },
    { ...valid, userId: 'other-user' },
    { ...valid, monthlyGoal: null },
    {}
  ]) {
    assert.equal((await request('/budgets', 'POST', input, auth)).status, 400);
  }
  assert.equal((await request('/budgets', 'POST', valid, auth)).status, 201);
});

test('preferences default, update, persistence and validation', async () => {
  const alice = await registerAndLogin('preferences-alice@example.com');
  const bob = await registerAndLogin('preferences-bob@example.com');

  const initial = await request('/users/me', 'GET', undefined, alice);
  assert.equal(initial.json.data.preferences.currency, 'INR');

  const updated = await request('/users/me/preferences', 'PATCH', { currency: 'USD' }, alice);
  assert.equal(updated.status, 200);
  assert.equal(updated.json.data.preferences.currency, 'USD');

  const reloaded = await request('/users/me', 'GET', undefined, alice);
  assert.equal(reloaded.json.data.preferences.currency, 'USD');
  assert.equal((await request('/users/me', 'GET', undefined, bob)).json.data.preferences.currency, 'INR');

  for (const invalid of [{ currency: 'usd' }, { currency: 'US' }, { currency: 'USD', userId: 'x' }, {}]) {
    assert.equal((await request('/users/me/preferences', 'PATCH', invalid, alice)).status, 400);
  }
  assert.equal((await request('/users/me/preferences', 'PATCH', { currency: 'EUR' })).status, 401);
});

test('currency preference follows the logged-in user across financial APIs', async () => {
  const alice = await registerAndLogin('currency-alice@example.com');
  const bob = await registerAndLogin('currency-bob@example.com');

  const transaction = { type: 'income', amount: 1500, category: 'salary', date: '2026-12-01' };
  const budget = { month: '2026-12', monthlyGoal: 1000, savingsTarget: 500 };

  assert.equal((await request('/users/me/preferences', 'PATCH', { currency: 'USD' }, alice)).status, 200);
  assert.equal((await request('/transactions', 'POST', transaction, alice)).json.meta.currency, 'USD');
  assert.equal((await request('/budgets', 'POST', budget, alice)).json.meta.currency, 'USD');

  for (const path of ['/transactions', '/summary', '/summary/categories', '/summary/trends', '/budgets', '/budgets/2026-12']) {
    const response = await request(path, 'GET', undefined, alice);
    assert.equal(response.status, 200);
    assert.equal(response.json.meta.currency, 'USD', path);
  }

  const bobSummary = await request('/summary', 'GET', undefined, bob);
  assert.equal(bobSummary.json.meta.currency, 'INR');

  // Changing display preference must not silently convert stored financial amounts.
  await request('/users/me/preferences', 'PATCH', { currency: 'EUR' }, alice);
  const after = await request('/summary', 'GET', undefined, alice);
  assert.equal(after.json.meta.currency, 'EUR');
  assert.equal(after.json.data.income, 1500);
});

test('summary and analytics integrate budget targets and preferred currency', async () => {
  const alice = await registerAndLogin('report-alice@example.com');
  const bob = await registerAndLogin('report-bob@example.com');

  await request('/users/me/preferences', 'PATCH', { currency: 'USD' }, alice);
  await request('/budgets', 'POST', {
    month: '2026-12', monthlyGoal: 1000, savingsTarget: 400
  }, alice);

  await request('/transactions', 'POST', {
    type: 'income', amount: 1500, category: 'salary', date: '2026-12-01'
  }, alice);
  await request('/transactions', 'POST', {
    type: 'expense', amount: 700, category: 'food', date: '2026-12-02'
  }, alice);

  const monthly = await request('/summary?month=2026-12', 'GET', undefined, alice);
  assert.equal(monthly.status, 200);
  assert.equal(monthly.json.data.currency, 'USD');
  assert.equal(monthly.json.meta.currency, 'USD');
  assert.equal(monthly.json.data.budget.remainingBudget, 300);
  assert.equal(monthly.json.data.budget.actualSavings, 800);
  assert.equal(monthly.json.data.budget.savingsTargetMet, true);

  const overview = await request('/summary', 'GET', undefined, alice);
  assert.equal(overview.json.data.budgetOverview.length, 1);
  assert.equal(overview.json.data.budgetOverview[0].budgetUsedPercent, 70);

  const trends = await request('/summary/trends', 'GET', undefined, alice);
  assert.equal(trends.json.data[0].budget.remainingBudget, 300);

  const filtered = await request('/summary?month=2026-12&type=income', 'GET', undefined, alice);
  assert.equal(filtered.json.data.budget, null);
  const filteredTrends = await request('/summary/trends?type=income', 'GET', undefined, alice);
  assert.equal(filteredTrends.json.data[0].budget.remainingBudget, 300);

  const other = await request('/summary', 'GET', undefined, bob);
  assert.equal(other.json.data.currency, 'INR');
  assert.deepEqual(other.json.data.budgetOverview, []);
  assert.equal(other.json.data.transactionCount, 0);
});
