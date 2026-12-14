/**
 * Pack Calculator maths (website content doc, section 6). Nothing here knows about specific products:
 * pack sizes and the suggested products come from the live catalog.
 * Fewest packs that cover the total; biggest pack first, topped up with the next size; on a tie, less extra wins.
 * Protein / energy from the pack label: 21 gm protein and 587 kcal per 100 gm.
 */
import type { Purpose } from '../data/catalog';

export type { Purpose };

export const PURPOSE_LABEL: Record<Purpose, string> = {
  snacking: 'Snacking',
  cooking: 'Cooking',
  gifting: 'Gifting',
  mix: 'A bit of everything',
};

/** "500 gm" → 500, "1 kg" → 1000; null when the label has no weight. */
export function gramsOf(label: string): number | null {
  const m = /(\d+(?:\.\d+)?)\s*(kg|gms?|g)\b/i.exec(label);
  if (!m) return null;
  return Math.round(Number(m[1]) * (m[2].toLowerCase() === 'kg' ? 1000 : 1));
}

/** `sizes` in grams, any order; the two largest are used (one size works too). */
export function planPacks(totalGm: number, sizes: number[] = [500, 350]): { big: number; small: number; gm: number; bigGm: number; smallGm: number } {
  const [bigGm, smallGm = 0] = [...new Set(sizes.filter((g) => g > 0))].sort((a, b) => b - a);
  if (totalGm <= 0 || !bigGm) return { big: 0, small: 0, gm: 0, bigGm: bigGm ?? 0, smallGm };
  const n = Math.ceil(totalGm / bigGm); // fewest packs: all big
  // With n packs, every big swapped for a small drops (bigGm - smallGm); keep as many smalls as still cover the total.
  const big = smallGm ? Math.max(0, Math.ceil((totalGm - smallGm * n) / (bigGm - smallGm))) : n;
  const small = n - big;
  return { big, small, gm: big * bigGm + small * smallGm, bigGm, smallGm };
}

export function plan(people: number, dailyGm: number, days: number, sizes?: number[]) {
  const totalGm = people * dailyGm * days;
  const packs = planPacks(totalGm, sizes);
  const perPerson = { protein: Math.round(dailyGm * 0.21 * 10) / 10, kcal: Math.round(dailyGm * 5.87) };
  const home = { protein: Math.round(people * dailyGm * 0.21 * 10) / 10, kcal: Math.round(people * dailyGm * 5.87) };
  return { totalGm, packs, perPerson, home };
}

/** Pack list (big first) split across the suggested products: half each, the extra pack to the first. */
export function splitPacks(packs: { big: number; small: number; bigGm: number; smallGm: number }, ids: string[]): { id: string; gm: number; qty: number }[] {
  const list: number[] = [...Array(packs.big).fill(packs.bigGm), ...Array(packs.small).fill(packs.smallGm)];
  const out = new Map<string, { id: string; gm: number; qty: number }>();
  list.forEach((gm, i) => {
    const id = ids[i % ids.length];
    const key = `${id}|${gm}`;
    const row = out.get(key) ?? { id, gm, qty: 0 };
    row.qty++;
    out.set(key, row);
  });
  return [...out.values()];
}

/**
 * Products to suggest for a purpose, from what the owner tagged in Admin → Products ("Pack Calculator: suggest for").
 * 'mix': up to two tagged mix, else the first snacking + first cooking product. Others: the first tagged product.
 * Nothing tagged: the cheapest in-stock product(s).
 */
export function suggest<T extends { id: string; calculatorFor: Purpose[]; minPrice: number; inStock: boolean }>(items: T[], purpose: Purpose): T[] {
  const tagged = (p: Purpose) => items.filter((i) => i.calculatorFor.includes(p));
  const want = purpose === 'mix' ? 2 : 1;
  let picked: T[];
  if (purpose === 'mix') {
    picked = tagged('mix').slice(0, 2);
    if (!picked.length) picked = [tagged('snacking')[0], tagged('cooking')[0]].filter((x): x is T => Boolean(x));
  } else {
    picked = tagged(purpose).slice(0, 1);
  }
  picked = picked.filter((p, i) => picked.findIndex((q) => q.id === p.id) === i);
  if (picked.length) return picked;
  return [...items].sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.minPrice - b.minPrice).slice(0, want);
}
