import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { useTestServer } from './support/server.js';

const request = useTestServer();

// --- register ---

// a new user gets 201, the same email again gets 409
test('user registration and duplicate rejection', async () => {
  const payload = { name: 'Test User', email: 'test@example.com', password: 'securepass123' };

  const created = await request('/users', 'POST', payload);
  assert.equal(created.status, 201);
  assert.equal(created.json.data.passwordHash, undefined);

  const duplicate = await request('/users', 'POST', payload);
  assert.equal(duplicate.status, 409);

  // email and password missing
  const missingFields = await request('/users', 'POST', { name: 'A' });
  assert.equal(missingFields.status, 400);
});

// these used to crash the server with a 500
test('register rejects bad input with 400 instead of crashing', async () => {
  const noBody = await request('/users', 'POST');
  assert.equal(noBody.status, 400);

  const emailNotText = await request('/users', 'POST', { name: 'A', email: 123, password: 'longpassword' });
  assert.equal(emailNotText.status, 400);

  const nameNotText = await request('/users', 'POST', { name: 5, email: 'a@b.com', password: 'longpassword' });
  assert.equal(nameNotText.status, 400);

  const badEmail = await request('/users', 'POST', { name: 'A', email: 'not-an-email', password: 'longpassword' });
  assert.equal(badEmail.status, 400);

  const shortPassword = await request('/users', 'POST', { name: 'A', email: 'short@example.com', password: 'short' });
  assert.equal(shortPassword.status, 400);
});

// " Trim@Example.com " and "trim@example.com" should count as the same email
test('register trims and lowercases email', async () => {
  const created = await request('/users', 'POST', { name: 'Trim', email: ' Trim@Example.com ', password: 'longpassword' });
  assert.equal(created.status, 201);
  assert.equal(created.json.data.email, 'trim@example.com');

  const sameEmail = await request('/users', 'POST', { name: 'Trim', email: 'trim@example.com', password: 'longpassword' });
  assert.equal(sameEmail.status, 409);
});

// --- login ---

// correct email and password gives back a token and the user (without the hash)
test('login returns a token and the public user', async () => {
  await request('/users', 'POST', { name: 'Log', email: ' Log@Example.com ', password: 'longpassword' });

  const res = await request('/users/login', 'POST', { email: 'log@example.com', password: 'longpassword' });

  assert.equal(res.status, 200);
  assert.equal(typeof res.json.data.token, 'string');
  assert.equal(res.json.data.user.email, 'log@example.com');
  assert.equal(res.json.data.user.passwordHash, undefined);
});

// wrong password and unknown email must look the same to the client
test('login rejects bad credentials with one message', async () => {
  const wrongPassword = await request('/users/login', 'POST', { email: 'log@example.com', password: 'wrongpassword' });
  const unknownEmail = await request('/users/login', 'POST', { email: 'nobody@example.com', password: 'longpassword' });

  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.equal(wrongPassword.json.error.message, unknownEmail.json.error.message);

  // missing fields are a 400, not a 401
  const noPassword = await request('/users/login', 'POST', { email: 'log@example.com' });
  assert.equal(noPassword.status, 400);

  const noBody = await request('/users/login', 'POST');
  assert.equal(noBody.status, 400);
});

// --- users/me ---

// log in, then use the token to fetch your own profile
test('me returns the logged in user', async () => {
  await request('/users', 'POST', { name: 'Me', email: 'me@example.com', password: 'longpassword' });
  const loginRes = await request('/users/login', 'POST', { email: 'me@example.com', password: 'longpassword' });
  const { token, user } = loginRes.json.data;

  const res = await request('/users/me', 'GET', undefined, { authorization: `Bearer ${token}` });
  assert.equal(res.status, 200);
  assert.equal(res.json.data.id, user.id);
  assert.equal(res.json.data.passwordHash, undefined);

  // no token, or a junk token, is a 401
  const noToken = await request('/users/me');
  assert.equal(noToken.status, 401);

  const junkToken = await request('/users/me', 'GET', undefined, { authorization: 'Bearer nope' });
  assert.equal(junkToken.status, 401);
});

// token is valid but the user it points to is gone
test('me gives 404 when the token user no longer exists', async () => {
  const token = jwt.sign({}, 'test-secret', { subject: 'missing-id', expiresIn: '1h' });

  const res = await request('/users/me', 'GET', undefined, { authorization: `Bearer ${token}` });
  assert.equal(res.status, 404);
});

// the token only needs the user id, the email shouldn't be readable inside it
test('login token carries only the user id', async () => {
  await request('/users', 'POST', { name: 'Tok', email: 'tok@example.com', password: 'longpassword' });
  const loginRes = await request('/users/login', 'POST', { email: 'tok@example.com', password: 'longpassword' });
  const { token, user } = loginRes.json.data;

  const payload = jwt.decode(token);
  assert.equal(payload.sub, user.id);
  assert.equal(payload.email, undefined);
});

// bcrypt only looks at the first 72 bytes, so longer passwords are refused
test('register rejects passwords longer than 72 characters', async () => {
  const res = await request('/users', 'POST', { name: 'Long', email: 'long@example.com', password: 'a'.repeat(73) });

  assert.equal(res.status, 400);
});
