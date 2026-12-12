import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../src/middleware/rateLimiter.js';
import { createCors } from '../src/middleware/cors.js';
import { createSummaryCache } from '../src/middleware/summaryCache.js';
import { useTestServer } from './support/server.js';

const request = useTestServer();

function fakeResponse() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    set(key, value) { headers[key] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; }
  };
}

test('rate limiter blocks after threshold and resets after window', () => {
  let now = 0;
  const middleware = createRateLimiter({ limit: 2, windowMs: 1000, now: () => now });
  const req = { ip: '127.0.0.1' };

  for (const expected of [200, 200, 429]) {
    const res = fakeResponse();
    middleware(req, res, () => {});
    assert.equal(res.statusCode, expected);
    if (expected === 429) {
      assert.equal(res.headers['Retry-After'], '1');
      assert.equal(res.body.error.message, 'Too many requests; try again later');
    }
  }

  now = 1000;
  const res = fakeResponse();
  middleware(req, res, () => {});
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['RateLimit-Remaining'], '1');
});

test('CORS allows configured origins and rejects unknown preflight', () => {
  const middleware = createCors({ origins: ['http://localhost:5173'] });
  const allowed = fakeResponse();
  middleware({ method: 'OPTIONS', get: () => 'http://localhost:5173' }, allowed, () => {});
  assert.equal(allowed.statusCode, 204);
  assert.equal(allowed.headers['Access-Control-Allow-Origin'], 'http://localhost:5173');

  const rejected = fakeResponse();
  middleware({ method: 'OPTIONS', get: () => 'https://untrusted.example' }, rejected, () => {});
  assert.equal(rejected.statusCode, 403);
  assert.equal(rejected.headers['Access-Control-Allow-Origin'], undefined);
});

test('summary cache is isolated by user, query and TTL', () => {
  let now = 0;
  const { cache, invalidateUser } = createSummaryCache({ ttlMs: 100, now: () => now });
  const makeRequest = (id, month = '') => ({ user: { id }, query: month ? { month } : {} });

  const first = fakeResponse();
  cache(makeRequest('alice'), first, () => first.json({ data: { balance: 10 } }));
  assert.equal(first.headers['X-Cache'], 'MISS');

  const hit = fakeResponse();
  cache(makeRequest('alice'), hit, () => { throw new Error('Cache should hit'); });
  assert.equal(hit.headers['X-Cache'], 'HIT');
  assert.equal(hit.body.data.balance, 10);

  const bob = fakeResponse();
  cache(makeRequest('bob'), bob, () => bob.json({ data: { balance: 0 } }));
  assert.equal(bob.headers['X-Cache'], 'MISS');

  const filtered = fakeResponse();
  cache(makeRequest('alice', '2026-12'), filtered, () => filtered.json({ data: { balance: 5 } }));
  assert.equal(filtered.headers['X-Cache'], 'MISS');

  invalidateUser('alice');
  const invalidated = fakeResponse();
  cache(makeRequest('alice'), invalidated, () => invalidated.json({ data: { balance: 20 } }));
  assert.equal(invalidated.headers['X-Cache'], 'MISS');

  now = 101;
  const expired = fakeResponse();
  cache(makeRequest('bob'), expired, () => expired.json({ data: { balance: 1 } }));
  assert.equal(expired.headers['X-Cache'], 'MISS');
});

test('E2E: summary cache hits, invalidates after writes and isolates users', async () => {
  async function session(email) {
    assert.equal((await request('/users', 'POST', {
      name: 'Cache User', email, password: 'longpassword123'
    })).status, 201);
    const login = await request('/users/login', 'POST', { email, password: 'longpassword123' });
    return { authorization: 'Bearer ' + login.json.data.token };
  }

  const alice = await session('cache-alice@example.com');
  const bob = await session('cache-bob@example.com');
  const getSummary = (headers, query = '') => request('/summary' + query, 'GET', undefined, headers);

  const first = await getSummary(alice);
  assert.equal(first.status, 200);
  assert.equal(first.json.data.balance, 0);

  const transaction = await request('/transactions', 'POST', {
    type: 'income', amount: 500, category: 'salary', date: '2026-12-01'
  }, alice);
  assert.equal(transaction.status, 201);

  const afterWrite = await getSummary(alice);
  assert.equal(afterWrite.json.data.balance, 500);

  await request('/budgets', 'POST', {
    month: '2026-12', monthlyGoal: 200, savingsTarget: 100
  }, alice);
  const withBudget = await getSummary(alice);
  assert.equal(withBudget.json.data.budgetOverview.length, 1);

  await request('/users/me/preferences', 'PATCH', { currency: 'USD' }, alice);
  const withPreference = await getSummary(alice);
  assert.equal(withPreference.json.meta.currency, 'USD');

  const other = await getSummary(bob);
  assert.equal(other.json.data.balance, 0);
  assert.equal(other.json.meta.currency, 'INR');

  const month = await getSummary(alice, '?month=2026-12');
  assert.equal(month.json.data.budget.month, '2026-12');
  assert.equal((await getSummary(alice, '?month=2026-12')).json.data.budget.month, '2026-12');
});
