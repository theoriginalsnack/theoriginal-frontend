import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gramsOf, plan, planPacks, splitPacks, suggest } from './packPlan.ts';

// Every "Example results" row from the content doc (500 gm + 350 gm packs).
const rows: [number, number, number, number, number, number, number, number][] = [
  // people, gm, days, total, 500s, 350s, protein/day (home), kcal/day (home)
  [1, 30, 30, 900, 2, 0, 6.3, 176],
  [2, 30, 30, 1800, 3, 1, 12.6, 352],
  [3, 30, 15, 1350, 2, 1, 18.9, 528],
  [4, 15, 30, 1800, 3, 1, 12.6, 352],
  [4, 30, 30, 3600, 6, 2, 25.2, 704],
  [6, 30, 30, 5400, 11, 0, 37.8, 1057],
];

test('pack plan matches every example in the content doc', () => {
  for (const [p, g, d, total, big, small, protein, kcal] of rows) {
    const r = plan(p, g, d, [350, 500]);
    assert.equal(r.totalGm, total);
    assert.deepEqual([r.packs.big, r.packs.small], [big, small], `${p}×${g}×${d}`);
    assert.deepEqual([r.home.protein, r.home.kcal], [protein, kcal], `${p}×${g}×${d}`);
  }
});

test('pack sizes come from the product: one size, or other sizes', () => {
  assert.deepEqual([planPacks(900, [250]).big, planPacks(900, [250]).small], [4, 0]);
  const r = planPacks(1800, [1000, 500]); // 2 packs needed; 1 kg + 500 gm would fall short, so 2 × 1 kg
  assert.deepEqual([r.big, r.small, r.gm], [2, 0, 2000]);
  const q = planPacks(1400, [1000, 500]); // 1 kg + 500 gm covers it
  assert.deepEqual([q.big, q.small, q.gm], [1, 1, 1500]);
  assert.equal(gramsOf('500 gm'), 500);
  assert.equal(gramsOf('1 kg'), 1000);
  assert.equal(gramsOf('Gift box'), null);
});

test('"a bit of everything": half each, the extra pack goes to the first product', () => {
  const s = splitPacks({ big: 3, small: 0, bigGm: 500, smallGm: 350 }, ['a', 'b']);
  assert.deepEqual(s, [{ id: 'a', gm: 500, qty: 2 }, { id: 'b', gm: 500, qty: 1 }]);
});

test('suggestions follow the admin tags, else the cheapest in stock', () => {
  const items = [
    { id: 'big', calculatorFor: ['gifting' as const], minPrice: 510, inStock: true },
    { id: 'mid', calculatorFor: ['snacking' as const], minPrice: 420, inStock: true },
    { id: 'small', calculatorFor: ['cooking' as const], minPrice: 410, inStock: true },
  ];
  assert.deepEqual(suggest(items, 'gifting').map((i) => i.id), ['big']);
  assert.deepEqual(suggest(items, 'mix').map((i) => i.id), ['mid', 'small']);
  const untagged = items.map((i) => ({ ...i, calculatorFor: [] }));
  assert.deepEqual(suggest(untagged, 'snacking').map((i) => i.id), ['small']);
});
