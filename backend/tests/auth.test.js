import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

// set the secret before auth.js loads the config
process.env.JWT_SECRET = 'test-secret';
const { authenticate } = await import('../src/middleware/auth.js');

// runs the middleware with a fake request and gives back what next() got
function run(authorization) {
  const req = {
    get: (name) => (name.toLowerCase() === 'authorization' ? authorization : undefined)
  };

  let passedError;
  authenticate(req, {}, (error) => {
    passedError = error;
  });

  return { req, error: passedError };
}

// good token: no error, and req.user.id comes from the token
test('sets req.user.id from a valid token', () => {
  const token = jwt.sign({}, 'test-secret', { subject: 'user-1', expiresIn: '1h' });

  const { req, error } = run(`Bearer ${token}`);

  assert.equal(error, undefined);
  assert.equal(req.user.id, 'user-1');
});

// no Authorization header at all
test('rejects missing header', () => {
  const { error } = run(undefined);

  assert.equal(error.status, 401);
  assert.equal(error.message, 'Authentication required');
});

// header is there but it's not "Bearer ..."
test('rejects wrong scheme', () => {
  const { error } = run('Basic abc');

  assert.equal(error.status, 401);
});

// someone made their own token with a different secret
test('rejects token signed with another secret', () => {
  const token = jwt.sign({}, 'other-secret', { subject: 'user-1' });

  const { error } = run(`Bearer ${token}`);

  assert.equal(error.status, 401);
  assert.equal(error.message, 'Invalid or expired token');
});

// token expired 10 seconds ago
test('rejects expired token', () => {
  const token = jwt.sign({}, 'test-secret', { subject: 'user-1', expiresIn: -10 });

  const { error } = run(`Bearer ${token}`);

  assert.equal(error.status, 401);
});

// unsigned token ("alg: none") must not be trusted
test('rejects alg none token', () => {
  const token = jwt.sign({}, '', { algorithm: 'none', subject: 'user-1' });

  const { error } = run(`Bearer ${token}`);

  assert.equal(error.status, 401);
});

// two spaces after Bearer is easy to type by hand, it should still work
test('accepts extra spaces between Bearer and the token', () => {
  const token = jwt.sign({}, 'test-secret', { subject: 'user-1', expiresIn: '1h' });

  const { req, error } = run(`Bearer   ${token}`);

  assert.equal(error, undefined);
  assert.equal(req.user.id, 'user-1');
});

// "Bearer <token> junk" is not a valid header
test('rejects extra parts after the token', () => {
  const token = jwt.sign({}, 'test-secret', { subject: 'user-1', expiresIn: '1h' });

  const { error } = run(`Bearer ${token} junk`);

  assert.equal(error.status, 401);
});

// just the word Bearer with no token
test('rejects Bearer with no token', () => {
  const { error } = run('Bearer');

  assert.equal(error.status, 401);
});

// a correctly signed token without a user id is useless, so it's a 401
test('rejects token without a user id', () => {
  const noSub = jwt.sign({}, 'test-secret', { expiresIn: '1h' });
  const stringPayload = jwt.sign('hello', 'test-secret');

  assert.equal(run(`Bearer ${noSub}`).error.message, 'Invalid or expired token');
  assert.equal(run(`Bearer ${stringPayload}`).error.status, 401);
});
