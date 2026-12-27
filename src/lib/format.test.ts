import test from 'node:test';
import assert from 'node:assert/strict';
import { inr, percentOff } from './format.ts';

test('discount percent', () => {
  assert.equal(percentOff(650, 730), 11);
  assert.equal(percentOff(730, 730), 0);
  assert.equal(percentOff(800, 730), 0);
  assert.equal(percentOff(0, 0), 0);
});

test('rupees: whole amounts without paise, paise always two digits', () => {
  assert.equal(inr(1234), '₹1,234');
  assert.equal(inr(18331.4), '₹18,331.40');
  assert.equal(inr('2714.4'), '₹2,714.40');
  assert.equal(inr(116.55), '₹116.55');
  assert.equal(inr(99.999), '₹100');
  assert.equal(inr(null), '₹0');
});
