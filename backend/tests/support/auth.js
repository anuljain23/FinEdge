import { randomUUID } from 'node:crypto';

// Use the real register/login routes so API tests exercise JWT authentication
// rather than bypassing middleware with hand-crafted request objects.
export async function createSession(request, label = 'test') {
  const email = label + '-' + randomUUID() + '@example.com';
  const password = 'secure-test-password';

  const created = await request('/users', 'POST', {
    name: label,
    email,
    password
  });

  if (created.status !== 201) {
    throw new Error('Unable to register test user');
  }

  const login = await request('/users/login', 'POST', { email, password });

  if (login.status !== 200) {
    throw new Error('Unable to log in test user');
  }

  return {
    user: login.json.data.user,
    token: login.json.data.token,
    headers: { authorization: 'Bearer ' + login.json.data.token }
  };
}
