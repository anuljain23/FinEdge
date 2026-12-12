import test from 'node:test';
import assert from 'node:assert/strict';
import { isWeakSecret } from '../src/config.js';

// the placeholder from .env.example, empty or short secrets must not be used
test('weak secrets are rejected', () => {
  assert.equal(isWeakSecret(undefined), true);
  assert.equal(isWeakSecret('change-me'), true);
  assert.equal(isWeakSecret('short'), true);
});

// a long random value is fine
test('long secret is accepted', () => {
  assert.equal(isWeakSecret('a-long-random-secret-value-123456'), false);
});
