/**
 * TO Box: the whole bag's cashew weight sets one discount for every pack in it:
 *   up to 2 kg → 5%, over 2 kg up to 5 kg → 10%, over 5 kg → 15%.
 * The discount is folded into the unit price. Mirror of theoriginal-be/src/utils/to-box.ts
 * (the backend is what charges) — keep the two in step.
 */
export const TO_BOX_TIERS = [
  { upToGrams: 2000, rate: 0.05, label: 'Up to 2 kg' },
  { upToGrams: 5000, rate: 0.1, label: '2 kg – 5 kg' },
  { upToGrams: Infinity, rate: 0.15, label: 'Above 5 kg' },
] as const;

/** Best TO Box saving, for copy ("up to 15% off"). */
export const TO_BOX_MAX_PERCENT = Math.round(TO_BOX_TIERS[TO_BOX_TIERS.length - 1].rate * 100);

const round2 = (n: number) => Math.round(n * 100) / 100;

export function boxRate(grams: number): number {
  if (!(grams > 0)) return 0;
  return TO_BOX_TIERS.find((t) => grams <= t.upToGrams)!.rate;
}

/** Where the bag stands: current rate and, if a better tier exists, the weight to go past (`overGrams`, the gap to it) and its rate. */
export function boxProgress(grams: number): { rate: number; nextRate: number | null; overGrams: number; gapGrams: number } {
  const g = Math.max(0, grams);
  const rate = boxRate(g);
  const i = TO_BOX_TIERS.findIndex((t) => g <= t.upToGrams);
  if (i < 0 || i >= TO_BOX_TIERS.length - 1) return { rate, nextRate: null, overGrams: 0, gapGrams: 0 };
  const over = TO_BOX_TIERS[i].upToGrams;
  return { rate, nextRate: TO_BOX_TIERS[i + 1].rate, overGrams: over, gapGrams: over - g };
}

export function applyToBox<T extends { quantity: number; price: number; grams?: number | null }>(items: T[]) {
  const packs = items.reduce((n, i) => n + i.quantity, 0);
  const grams = items.reduce((n, i) => n + (Number(i.grams) || 0) * i.quantity, 0);
  const rate = boxRate(grams);
  let boxDiscount = 0;
  const out = items.map((it) => {
    const price = round2(it.price * (1 - rate));
    boxDiscount += (it.price - price) * it.quantity;
    return { ...it, price, listPrice: it.price };
  });
  return { items: out, packs, grams, rate, boxDiscount: round2(boxDiscount) };
}
