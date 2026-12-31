import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amountIn, factsFor, gramsOf, LABEL_NUTRITION, plan, planPacks, proteinOf, splitPacks } from './packPlan.ts';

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
    const [energy, prot] = LABEL_NUTRITION.facts;
    assert.equal(amountIn(prot, p * g), `${protein} gm`);
    assert.equal(amountIn(energy, p * g), `${kcal.toLocaleString('en-IN')} kcal`);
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

test('nutrition: label facts, the product\'s own protein, and amounts that follow weight and pack count', () => {
  const { facts } = LABEL_NUTRITION;
  const protein = (typed: string) => proteinOf(factsFor(facts, typed))!.per100;
  assert.deepEqual(['', 'abc', '0', '500', '21.5g', '18 gm'].map(protein), [21, 21, 21, 21, 21.5, 18]);
  const { packs } = plan(4, 30, 30, [350, 500]); // 6 x 500 + 2 x 350
  assert.equal(packs.gm, 3700);
  assert.equal(amountIn(proteinOf(facts)!, packs.gm), '777 gm');
  const of = (name: string, gm: number) => amountIn(facts.find((f) => f.name === name)!, gm);
  assert.deepEqual([of('Energy', 3700), of('Total fat', 3700), of('Iron', 30), of('Calcium', 3700), of('Cholesterol', 3700)], ['21,719 kcal', '1.7 kg', '1.7 mg', '1.7 gm', '0 gm']);
});
