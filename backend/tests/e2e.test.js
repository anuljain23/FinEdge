import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

const root = new URL('../', import.meta.url);
function transaction(type, amount, date, category = 'Food') {
  return { type, amount, date, category };
}

// Reserve an available local port for the real backend child process.
async function freePort() {
  const { createServer } = await import('node:net');
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));

  return port;
}

// Boot server.js with a test-only JWT secret and isolated persistent storage.
async function launch(dataDir) {
  const port = await freePort();
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: root,
    env: {
      ...process.env,
      DATA_DIR: dataDir,
      PORT: String(port),
      JWT_SECRET: 'e2e-isolated-secret',
      JWT_EXPIRES_IN: '1h'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  child.stdout.on('data', chunk => {
    logs += chunk.toString();
  });

  child.stderr.on('data', chunk => {
    logs += chunk.toString();
  });
  const base = `http://127.0.0.1:${port}`;

  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) {
      throw new Error(`Server exited: ${logs}`);
    }
    try {
      const response = await fetch(`${base}/health`, {
        signal: AbortSignal.timeout(500)
      });
      if (response.ok) {
        return { child, base };
      }
    } catch {
      // The process may still be starting and binding its HTTP port.
    }

    await delay(50);
  }
  child.kill();

  throw new Error(`Server did not become ready: ${logs}`);
}

// Always terminate the child process, even when an assertion fails.
async function stop(child) {
  if (!child || child.exitCode !== null) {
    return;
  }
  child.kill('SIGTERM');
  await Promise.race([
    once(child, 'exit'),
    delay(3000)
  ]);
  if (child.exitCode === null) {
    child.kill('SIGKILL');
  }
}

// Send actual HTTP requests; no route, service, or file-system mocks are used.
async function api(base, path, method = 'GET', body, token) {
  const response = await fetch(base + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000)
  });
  return {
    status: response.status,
    body: response.status === 204 ? null : await response.json()
  };
}

// Exercise public registration and login to obtain a real signed token.
async function registerAndLogin(base, label) {
  const email = `${label}@example.com`;
  const registered = await api(base, '/users', 'POST', {
    name: label,
    email,
    password: 'longpassword123'
  });
  assert.equal(registered.status, 201);
  const loggedIn = await api(base, '/users/login', 'POST', {
    email,
    password: 'longpassword123'
  });
  assert.equal(loggedIn.status, 200);
  assert.equal(loggedIn.body.data.user.id, registered.body.data.id);
  return {
    id: registered.body.data.id,
    token: loggedIn.body.data.token,
    email
  };
}

test('E2E: registration → login → profile → isolated CRUD → summary → restart persistence', { timeout: 30000 }, async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'finedge-e2e-'));
  let server;
  try {
    server = await launch(dataDir);
    let base = server.base;
    assert.deepEqual((await api(base, '/health')).body, { status: 'ok' });
    assert.equal((await api(base, '/missing')).status, 404);
    const alice = await registerAndLogin(base, 'e2e-alice');
    const bob = await registerAndLogin(base, 'e2e-bob');
    assert.equal((await api(base, '/users/me', 'GET', undefined, alice.token)).body.data.id, alice.id);
    assert.equal((await api(base, '/transactions')).status, 401);
    assert.equal((await api(base, '/summary')).status, 401);
    assert.equal((await api(base, '/summary', 'GET', undefined, 'bad.jwt')).status, 401);

    const income = await api(base, '/transactions', 'POST', transaction('income', 2000, '2026-12-01', 'Salary'), alice.token);
    const expense = await api(base, '/transactions', 'POST', transaction('expense', 300, '2026-12-02'), alice.token);
    const bobExpense = await api(base, '/transactions', 'POST', transaction('expense', 75, '2026-11-30'), bob.token);
    for (const created of [income, expense, bobExpense]) {
      assert.equal(created.status, 201);
    }
    assert.equal(income.body.data.userId, alice.id);
    assert.equal(bobExpense.body.data.userId, bob.id);
    const id = expense.body.data.id;
    assert.equal((await api(base, '/transactions', 'GET', undefined, alice.token)).body.data.length, 2);
    assert.equal(
      (await api(base, '/transactions?month=2026-12&type=expense', 'GET', undefined, alice.token)).body.data.length, 1
    );
    assert.equal((await api(base, `/transactions/${id}`, 'GET', undefined, bob.token)).status, 404);
    assert.equal(
      (await api(base, `/transactions/${id}`, 'PATCH', { amount: 1 }, bob.token)).status, 404
    );
    assert.equal((await api(base, `/transactions/${id}`, 'DELETE', undefined, bob.token)).status, 404);
    assert.equal(
      (await api(base, '/transactions', 'POST', { ...transaction('expense', 1, '2026-12-03'), userId: bob.id }, alice.token)).status, 400
    );
    assert.equal(
      (await api(base, `/transactions/${id}`, 'PATCH', { userId: bob.id }, alice.token)).status, 400
    );
    assert.equal(
      (await api(base, '/summary?month=2026-13', 'GET', undefined, alice.token)).status, 400
    );
    assert.equal(
      (await api(base, `/transactions/${id}`, 'PATCH', { amount: 450, note: 'Groceries' }, alice.token)).status, 200
    );
    assert.equal((await api(base, '/summary', 'GET', undefined, alice.token)).body.data.balance, 1550);
    assert.equal((await api(base, '/summary', 'GET', undefined, bob.token)).body.data.balance, -75);
    assert.equal(
      (await api(base, '/summary?month=2026-12', 'GET', undefined, bob.token)).body.data.transactionCount, 0
    );

    // Verify the file store saved hashed passwords and user-owned transactions.
    const usersOnDisk = JSON.parse(await readFile(join(dataDir, 'users.json'), 'utf8'));
    const transactionsOnDisk = JSON.parse(await readFile(join(dataDir, 'transactions.json'), 'utf8'));
    assert.equal(usersOnDisk.length, 2);
    assert.equal(transactionsOnDisk.length, 3);
    assert.ok(usersOnDisk.every(user => typeof user.passwordHash === 'string' && !Object.hasOwn(user, 'password')));
    assert.ok(transactionsOnDisk.every(row => row.userId === alice.id || row.userId === bob.id));

    // Restart with the same data directory to prove persistence across processes.
    await stop(server.child);
    server = await launch(dataDir);
    base = server.base;
    assert.equal((await api(base, '/users/me', 'GET', undefined, alice.token)).body.data.id, alice.id);
    assert.equal((await api(base, '/summary', 'GET', undefined, alice.token)).body.data.balance, 1550);
    assert.equal((await api(base, '/summary', 'GET', undefined, bob.token)).body.data.balance, -75);
    assert.equal(
      (await api(base, `/transactions/${id}`, 'DELETE', undefined, alice.token)).status, 204
    );
    assert.equal((await api(base, '/summary', 'GET', undefined, alice.token)).body.data.balance, 2000);
    assert.equal((await api(base, `/transactions/${id}`, 'GET', undefined, alice.token)).status, 404);
    assert.equal((await api(base, '/summary', 'GET', undefined, bob.token)).body.data.balance, -75);
  } finally {
    await stop(server?.child);
    await rm(dataDir, { recursive: true, force: true });
  }
});
