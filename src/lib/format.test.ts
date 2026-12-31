import test from 'node:test';
import assert from 'node:assert/strict';
import { percentOff } from './format.ts';

test('discount percent', () => {
  assert.equal(percentOff(650, 730), 11);
  assert.equal(percentOff(730, 730), 0);
  assert.equal(percentOff(800, 730), 0);
  assert.equal(percentOff(0, 0), 0);
});
