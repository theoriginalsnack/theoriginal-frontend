import test from 'node:test';
import assert from 'node:assert/strict';
import { mobileInput } from './phone.ts';

test('mobile field keeps the 10-digit national number', () => {
  assert.equal(mobileInput('9876543210'), '9876543210');
  assert.equal(mobileInput('+91 98765 43210'), '9876543210');
  assert.equal(mobileInput('+919876543210'), '9876543210');
  assert.equal(mobileInput('919876543210'), '9876543210');
  assert.equal(mobileInput('09876543210'), '9876543210');
  assert.equal(mobileInput('98765-43210'), '9876543210');
  // A real number that starts with 91 is left alone while typing.
  assert.equal(mobileInput('9123456789'), '9123456789');
  assert.equal(mobileInput('912345'), '912345');
  assert.equal(mobileInput(''), '');
});
