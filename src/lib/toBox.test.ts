import { test } from "node:test";
import assert from "node:assert/strict";
import { applyToBox, boxRate, boxProgress } from "./toBox.ts";

test("tiers mirror the backend: ≤2 kg 5%, >2–5 kg 10%, >5 kg 15%", () => {
  assert.deepEqual([0, 350, 2000, 2001, 5000, 5001].map(boxRate), [0, 0.05, 0.05, 0.1, 0.1, 0.15]);
});

test("4 × 500 g ₹600 → 5%: save ₹120", () => {
  const r = applyToBox([{ quantity: 4, price: 600, grams: 500 }]);
  assert.equal(r.boxDiscount, 120);
  assert.equal(r.items[0].price, 570);
});

test("mixed 3 kg bag → 10% on every line (same numbers as the backend test)", () => {
  const r = applyToBox([{ quantity: 2, price: 730, grams: 500 }, { quantity: 2, price: 1400, grams: 1000 }]);
  assert.deepEqual(r.items.map((i) => i.price), [657, 1260]);
  assert.equal(r.boxDiscount, 426);
});

test("progress: grams to the next tier", () => {
  assert.deepEqual(boxProgress(1500), { rate: 0.05, nextRate: 0.1, overGrams: 2000, gapGrams: 500 });
  assert.deepEqual(boxProgress(2000), { rate: 0.05, nextRate: 0.1, overGrams: 2000, gapGrams: 0 });
  assert.deepEqual(boxProgress(3000), { rate: 0.1, nextRate: 0.15, overGrams: 5000, gapGrams: 2000 });
  assert.deepEqual(boxProgress(6000), { rate: 0.15, nextRate: null, overGrams: 0, gapGrams: 0 });
});
