import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { logger } from '../src/middleware/logger.js';

// each line should start with an ISO time so logs can be read later
test('logs method, url, status and time with a timestamp', (t) => {
  // swap console.info for a fake so we can read what was logged
  const info = t.mock.method(console, 'info', () => {});

  const req = { method: 'GET', originalUrl: '/users/me' };
  const res = new EventEmitter();
  res.statusCode = 200;

  let nextCalled = false;
  logger(req, res, () => {
    nextCalled = true;
  });

  // express fires "finish" when the response is sent
  res.emit('finish');

  assert.equal(nextCalled, true);
  assert.equal(info.mock.callCount(), 1);
  assert.match(info.mock.calls[0].arguments[0], /^\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] GET \/users\/me 200 \d+ms$/);
});
