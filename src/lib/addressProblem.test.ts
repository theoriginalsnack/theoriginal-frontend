import test from 'node:test';
import assert from 'node:assert/strict';
import { addressProblem } from './addressProblem.ts';

const ok = { name: 'Asha', phone: '9876543210', line1: '12 Street', line2: '', city: 'Palasa', state: 'Andhra Pradesh', zipCode: '532222' };

test('saved-address form names the field to fix', () => {
  assert.equal(addressProblem(ok), null);
  assert.equal(addressProblem({ ...ok, name: ' ' })?.field, 'name');
  assert.equal(addressProblem({ ...ok, phone: '5123456789' })?.field, 'phone');
  assert.equal(addressProblem({ ...ok, line1: 'a' })?.field, 'line1');
  assert.equal(addressProblem({ ...ok, city: '' })?.field, 'city');
  assert.equal(addressProblem({ ...ok, state: '' })?.field, 'state');
  assert.equal(addressProblem({ ...ok, zipCode: '012345' })?.field, 'zipCode');
  assert.equal(addressProblem({ ...ok, line2: '' }), null);
});
