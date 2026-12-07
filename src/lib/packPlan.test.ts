import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan, splitPacks } from './packPlan.ts';

// Every "Example results" row from the content doc.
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
    const r = plan(p, g, d);
    assert.equal(r.totalGm, total);
    assert.deepEqual([r.packs.big, r.packs.small], [big, small], `${p}×${g}×${d}`);
    assert.deepEqual([r.home.protein, r.home.kcal], [protein, kcal], `${p}×${g}×${d}`);
  }
});

test('"a bit of everything": half each, the extra pack goes to W240', () => {
  const s = splitPacks({ big: 3, small: 0 }, ['w240', 'splits']);
  assert.deepEqual(s, [{ grade: 'w240', size: '500 gm', qty: 2 }, { grade: 'splits', size: '500 gm', qty: 1 }]);
});
