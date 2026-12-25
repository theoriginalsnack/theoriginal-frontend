import test from 'node:test';
import assert from 'node:assert/strict';
import { maxPacks, packsThatFit, limitMessage } from './cartLimits.ts';

test('max packs: stock and the pack maximum both cap the bag', () => {
  assert.equal(maxPacks({ available: 3, inStock: true, maxQty: 20 }), 3);
  assert.equal(maxPacks({ available: 100, inStock: true, maxQty: 20 }), 20);
  assert.equal(maxPacks({ available: 100, inStock: true, maxQty: null }), 20);
  assert.equal(maxPacks({ available: 0, inStock: false, maxQty: 20 }), 0);
  // Backorder: in stock with nothing available, only the maximum applies.
  assert.equal(maxPacks({ available: 0, inStock: true, maxQty: 5 }), 5);
});

test('packs that fit next to what is already in the bag', () => {
  const low = { available: 3, inStock: true, maxQty: 20 };
  assert.equal(packsThatFit(low, 0, 20), 3);
  assert.equal(packsThatFit(low, 2, 5), 1);
  assert.equal(packsThatFit(low, 3, 1), 0);
  assert.equal(packsThatFit({ available: 100, inStock: true, maxQty: 20 }, 20, 1), 0);
});

test('limit message names the real reason', () => {
  assert.match(limitMessage({ available: 3, inStock: true, maxQty: 20 }), /Only 3 left/);
  assert.match(limitMessage({ available: 100, inStock: true, maxQty: 20 }), /up to 20/);
  assert.match(limitMessage({ available: 0, inStock: false, maxQty: 20 }), /out of stock/);
});
