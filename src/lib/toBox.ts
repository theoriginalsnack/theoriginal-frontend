/**
 * TO Box: every 4 packs in the cart make a box, and the packs in full boxes get 10% off.
 * Packs are boxed highest-price first (the customer gets the bigger saving). The discount is folded
 * into the unit price, so coupons, per-item paid amounts, invoices, refunds and COD amounts all
 * follow from one number. Used by the cart summary, coupon checks and order checkout alike.
 *
 * Mirror of theoriginal-be/src/utils/to-box.ts (the backend is what charges) — keep the two in step.
 */
export const TO_BOX_SIZE = 4;
export const TO_BOX_RATE = 0.1;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function applyToBox<T extends { quantity: number; price: number }>(items: T[]) {
  const packs = items.reduce((n, i) => n + i.quantity, 0);
  const boxes = Math.floor(packs / TO_BOX_SIZE);
  let toBox = boxes * TO_BOX_SIZE;
  const boxed = new Map<number, number>();
  for (const idx of [...items.keys()].sort((a, b) => items[b].price - items[a].price)) {
    const k = Math.min(toBox, items[idx].quantity);
    boxed.set(idx, k);
    toBox -= k;
  }
  let boxDiscount = 0;
  const out = items.map((it, idx) => {
    const k = boxed.get(idx) ?? 0;
    if (!k) return { ...it, listPrice: it.price };
    // ponytail: a line only partly in a box gets the average unit price (rounded to paise); exact for whole-rupee prices.
    const price = round2(it.price - (round2(it.price * TO_BOX_RATE) * k) / it.quantity);
    boxDiscount += (it.price - price) * it.quantity;
    return { ...it, price, listPrice: it.price };
  });
  return { items: out, packs, boxes, boxDiscount: round2(boxDiscount) };
}
