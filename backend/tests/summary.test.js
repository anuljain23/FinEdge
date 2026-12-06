import test from 'node:test';
import assert from 'node:assert/strict';
import { useTestServer } from './support/server.js';
const request = useTestServer();
test('summary totals, monthly trends and filters', async () => {
  for (const row of [
    {type:'income',amount:1000,category:'salary',date:'2026-02-01'},
    {type:'expense',amount:300,category:'food',date:'2026-02-02'},
    {type:'expense',amount:50,category:'food',date:'2026-01-01'}
  ]) assert.equal((await request('/transactions','POST',row)).status,201);
  const summary = (await request('/summary')).json.data;
  assert.equal(summary.balance,650);
  assert.equal(summary.monthlyTrends[0].month,'2026-01');
  assert.equal(summary.monthlyTrends[1].expenses,300);
  assert.equal((await request('/summary?month=2026-02')).json.data.balance,700);
});
