import { before, after } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export function useTestServer() {
  let server, base, folder;
  before(async () => {
    process.env.NODE_ENV = 'test';
    folder = await mkdtemp(join(tmpdir(), 'finedge-test-'));
    process.env.DATA_DIR = folder;
    // tokens need a secret, set one for every test file before app.js loads config
    if (!process.env.JWT_SECRET) process.env.JWT_SECRET = 'test-secret';
    const { app } = await import('../../src/app.js');
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    if (server?.listening) await new Promise(resolve => server.close(resolve));
    if (folder) await rm(folder, { recursive: true, force: true });
  });
  return async function request(path, method = 'GET', body, headers = {}) {
    const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, json: res.status === 204 ? null : await res.json() };
  };
}
