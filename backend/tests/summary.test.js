import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';
import { summarize, categoryBreakdown, monthlyTrends, round } from '../src/utils/analytics.js';

const request = useTestServer();

const rows = [
  { type: 'income', amount: 1000, category: 'salary', date: '2026-02-01' },
  { type: 'expense', amount: 300, category: 'food', date: '2026-02-02' },
  { type: 'expense', amount: 100, category: 'rent', date: '2026-02-20' },
  { type: 'expense', amount: 50, category: 'food', date: '2026-01-15' },
  { type: 'income', amount: 0.1, category: 'interest', date: '2026-03-01' },
  { type: 'income', amount: 0.2, category: 'interest', date: '2026-03-02' }
];

test('analytics: summarize totals, balance and savings rate', () => {
  const result = summarize(rows);
  assert.deepEqual(result, { income: 1000.3, expenses: 450, balance: 550.3, savingsRate: 55.01, transactionCount: 6 });
  assert.equal(summarize([]).savingsRate, null);
  assert.equal(round(0.1 + 0.2), 0.3);
});

test('analytics: category breakdown is sorted with shares per type', () => {
  const result = categoryBreakdown(rows);
  assert.deepEqual(result[0], { category: 'salary', type: 'income', total: 1000, count: 1, share: 99.97 });
  const food = result.find(item => item.category === 'food');
  assert.deepEqual(food, { category: 'food', type: 'expense', total: 350, count: 2, share: 77.78 });
  assert.deepEqual(categoryBreakdown([]), []);
});

test('analytics: monthly trends are chronological with month-over-month change', () => {
  const result = monthlyTrends(rows);
  assert.deepEqual(result.map(item => item.month), ['2026-01', '2026-02', '2026-03']);
  assert.equal(result[0].expenseChangePercent, null);
  assert.equal(result[0].savingsRate, null);
  assert.deepEqual(result[1], {
    month: '2026-02', income: 1000, expenses: 400, balance: 600, savingsRate: 60, transactionCount: 3, expenseChangePercent: 700
  });
  // March has no expenses after a month with expenses: -100% change.
  assert.equal(result[2].expenseChangePercent, -100);
  assert.equal(result[2].income, 0.3);
});

test('GET /summary and reports with filters', async () => {
  for (const row of rows) assert.equal((await request('/transactions', 'POST', row)).status, 201);

  const summary = (await request('/summary')).json.data;
  assert.equal(summary.balance, 550.3);
  assert.deepEqual(summary.filters, {});
  assert.equal(summary.monthlyTrends[0].month, '2026-01');
  assert.equal(summary.monthlyTrends[1].expenses, 400);
  assert.equal(summary.categoryBreakdown.length, 4);

  assert.equal((await request('/summary?month=2026-02')).json.data.balance, 600);

  const range = (await request('/summary?from=2026-01-10&to=2026-02-05')).json.data;
  assert.deepEqual(range.filters, { from: '2026-01-10', to: '2026-02-05' });
  assert.equal(range.transactionCount, 3);
  assert.equal(range.expenses, 350);

  const food = (await request('/summary?category=FOOD&type=expense')).json.data;
  assert.equal(food.expenses, 350);
  assert.equal(food.income, 0);

  const categories = await request('/summary/categories?type=expense');
  assert.equal(categories.status, 200);
  assert.deepEqual(categories.json.data.map(item => item.category), ['food', 'rent']);

  const trends = await request('/summary/trends?from=2026-02-01');
  assert.deepEqual(trends.json.data.map(item => item.month), ['2026-02', '2026-03']);

  assert.equal((await request('/transactions?from=2026-02-02&to=2026-02-20')).json.data.length, 2);
});

test('summary and transaction filters are validated', async () => {
  for (const query of ['type=gift', 'month=2026-13', 'month=26-01', 'from=2026-02-30', 'to=yesterday',
    'from=2026-03-01&to=2026-02-01', 'category=%20', 'type=income&type=expense']) {
    const res = await request(`/summary?${query}`);
    assert.equal(res.status, 400, query);
    assert.ok(res.json.error.message, query);
  }
  assert.equal((await request('/summary/trends?month=bad')).status, 400);
  assert.equal((await request('/transactions?from=bad')).status, 400);
});
