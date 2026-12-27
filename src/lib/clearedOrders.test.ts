import test from 'node:test';
import assert from 'node:assert/strict';
import { firstClearFor } from './clearedOrders.ts';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

test('a paid order empties the guest bag once', () => {
  const s = memory();
  assert.equal(firstClearFor('ORD_1', s), true);
  assert.equal(firstClearFor('ORD_1', s), false);
  assert.equal(firstClearFor('ORD_2', s), true);
});

test('keeps only the most recent orders and survives junk', () => {
  const s = memory();
  for (let i = 0; i < 25; i++) firstClearFor(`ORD_${i}`, s);
  assert.equal(firstClearFor('ORD_24', s), false);
  assert.equal(firstClearFor('ORD_0', s), true);
  s.setItem('to_bag_cleared_for', '{not json');
  assert.equal(firstClearFor('ORD_X', s), true);
});
