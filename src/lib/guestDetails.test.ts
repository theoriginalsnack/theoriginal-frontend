import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_GUEST, guestErrors } from './guestDetails.ts';

test('every field except the landmark is required', () => {
  assert.deepEqual(Object.keys(guestErrors(EMPTY_GUEST)).sort(), ['city', 'email', 'line1', 'name', 'phone', 'state', 'zipCode']);
});
test('a complete form passes; wrong phone, PIN and email are caught', () => {
  const ok = { ...EMPTY_GUEST, name: 'Asha', phone: '9876543210', email: 'a@b.in', zipCode: '530002', line1: '12 Beach Road', city: 'Vizag', state: 'Andhra Pradesh' };
  assert.deepEqual(guestErrors(ok), {});
  assert.deepEqual(Object.keys(guestErrors({ ...ok, phone: '1234567890', zipCode: '012345', email: 'a@b' })).sort(), ['email', 'phone', 'zipCode']);
});
