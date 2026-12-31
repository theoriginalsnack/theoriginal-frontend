/**
 * Pack Calculator maths (website content doc, section 6). Nothing here knows about specific products:
 * pack sizes come from the live catalog.
 * Fewest packs that cover the total; biggest pack first, topped up with the next size; on a tie, less extra wins.
 * Nutrition comes from the pack label facts in Admin → Settings; a product's own protein value (Admin → Products) wins over the label's.
 */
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

export interface NutritionFact { name: string; /** Amount in 100 gm. */ per100: number; unit: 'kcal' | 'gm' | 'mg' }
export interface Nutrition { /** Cashew one person eats in a day. */ dailyGm: number; facts: NutritionFact[] }

/** The printed pack label: used until Admin → Settings answers. */
export const LABEL_NUTRITION: Nutrition = {
  dailyGm: 25,
  facts: [
    { name: 'Energy', per100: 587, unit: 'kcal' },
    { name: 'Protein', per100: 21, unit: 'gm' },
    { name: 'Carbohydrates', per100: 22.3, unit: 'gm' },
    { name: 'Total sugars', per100: 0, unit: 'gm' },
    { name: 'Total fat', per100: 46, unit: 'gm' },
    { name: 'Dietary fibre', per100: 3.8, unit: 'gm' },
    { name: 'Cholesterol', per100: 0, unit: 'gm' },
    { name: 'Iron', per100: 5.8, unit: 'mg' },
    { name: 'Sodium', per100: 9, unit: 'mg' },
    { name: 'Calcium', per100: 45, unit: 'mg' },
  ],
};

const isProtein = (f: NutritionFact) => f.name.trim().toLowerCase() === 'protein';

/** The label facts with this product's own protein ("21", "21 gm", "21.5g"), when it has a sensible one. */
export function factsFor(facts: NutritionFact[], productProtein: string): NutritionFact[] {
  const n = parseFloat(productProtein);
  return n > 0 && n <= 100 ? facts.map((f) => (isProtein(f) ? { ...f, per100: n } : f)) : facts;
}

export const proteinOf = (facts: NutritionFact[]) => facts.find(isProtein);

/** A fact for `grams` of cashew: "6.3 gm", "1.7 mg", "21,132 kcal"; big amounts move up a unit ("1.3 gm", "1.7 kg"). */
export function amountIn(f: NutritionFact, grams: number): string {
  let n = (f.per100 * grams) / 100;
  let unit: string = f.unit;
  if (unit === 'mg' && n >= 1000) { n /= 1000; unit = 'gm'; }
  if (unit === 'gm' && n >= 1000) { n /= 1000; unit = 'kg'; }
  const digits = unit === 'kcal' || (n >= 100 && unit !== 'kg') ? 0 : unit === 'kg' ? 2 : 1;
  return `${Number(n.toFixed(digits)).toLocaleString('en-IN')} ${unit}`;
}

export function plan(people: number, dailyGm: number, days: number, sizes?: number[]) {
  const totalGm = people * dailyGm * days;
  return { totalGm, packs: planPacks(totalGm, sizes) };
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
