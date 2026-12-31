import { test } from "node:test";
import assert from "node:assert/strict";
import { applyToBox } from "./toBox.ts";

const total = (r: ReturnType<typeof applyToBox>) => r.items.reduce((s, i) => s + i.price * i.quantity, 0);

test("doc example: 4 × W240 500 gm ₹2,400 → ₹2,160, save ₹240", () => {
  const r = applyToBox([{ quantity: 4, price: 600 }]);
  assert.equal(r.boxes, 1);
  assert.equal(r.boxDiscount, 240);
  assert.equal(total(r), 2160);
});

test("doc example: W180 500, W240 350, W320 350, Splits 500 → ₹2,150 → ₹1,935", () => {
  const r = applyToBox([{ quantity: 1, price: 730 }, { quantity: 1, price: 420 }, { quantity: 1, price: 410 }, { quantity: 1, price: 590 }]);
  assert.equal(total(r), 1935);
  assert.equal(r.boxDiscount, 215);
});

test("under 4 packs: no box, prices untouched", () => {
  const r = applyToBox([{ quantity: 3, price: 600 }]);
  assert.equal(r.boxes, 0);
  assert.equal(r.boxDiscount, 0);
  assert.equal(r.items[0].price, 600);
});

test("5 packs: the 4 dearest are boxed, the cheapest pays full price", () => {
  const r = applyToBox([{ quantity: 1, price: 410 }, { quantity: 4, price: 730 }]);
  assert.equal(r.items[0].price, 410);
  assert.equal(r.items[1].price, 657);
  assert.equal(r.boxDiscount, 292);
});

test("a line partly in a box gets the average unit price; 8 packs = 2 boxes", () => {
  const r = applyToBox([{ quantity: 5, price: 600 }]);
  assert.equal(r.items[0].price, 552); // 4 of 5 boxed: (3000 − 240) / 5
  assert.equal(applyToBox([{ quantity: 8, price: 410 }]).boxes, 2);
});
