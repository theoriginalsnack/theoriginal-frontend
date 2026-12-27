import test from 'node:test';
import assert from 'node:assert/strict';
import { loginProblem } from './loginProblem.ts';

const empty = { name: '', email: '', password: '' };

test('sign-up checks fields in the order they appear: name, email, password', () => {
  assert.equal(loginProblem('sign-up', empty)?.field, 'login-name');
  assert.equal(loginProblem('sign-up', { ...empty, name: 'Asha' })?.field, 'login-email');
  assert.equal(loginProblem('sign-up', { name: 'Asha', email: 'a@b.in', password: 'short' })?.field, 'login-password');
  assert.equal(loginProblem('sign-up', { name: 'Asha', email: 'a@b.in', password: 'long-enough-1' }), null);
});

test('sign-in and reset ask only for what they use', () => {
  assert.equal(loginProblem('sign-in', { ...empty, email: 'a@b.in' })?.message, 'Please enter your password.');
  assert.equal(loginProblem('sign-in', { ...empty, email: 'a@b.in', password: 'x' }), null);
  assert.equal(loginProblem('forgot', { ...empty, email: 'nope' })?.field, 'login-email');
  assert.equal(loginProblem('forgot', { ...empty, email: ' A@B.in ' }), null);
});
