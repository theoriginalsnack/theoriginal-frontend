/**
 * Pack Calculator maths (website content doc, section 6).
 * Fewest packs that cover the total; 500 gm first, topped up with 350 gm; on a tie, less extra wins.
 * Protein / energy from the pack label: 21 gm protein and 587 kcal per 100 gm.
 */
export type Purpose = 'snacking' | 'cooking' | 'gifting' | 'mix';

export function planPacks(totalGm: number): { big: number; small: number; gm: number } {
  if (totalGm <= 0) return { big: 0, small: 0, gm: 0 };
  const n = Math.ceil(totalGm / 500); // fewest packs: all 500s
  // With n packs, every 500 swapped for a 350 drops 150 gm; keep as many 350s as still cover the total.
  const big = Math.max(0, Math.ceil((totalGm - 350 * n) / 150));
  const small = n - big;
  return { big, small, gm: big * 500 + small * 350 };
}

export function plan(people: number, dailyGm: number, days: number) {
  const totalGm = people * dailyGm * days;
  const packs = planPacks(totalGm);
  const perPerson = { protein: Math.round(dailyGm * 0.21 * 10) / 10, kcal: Math.round(dailyGm * 5.87) };
  const home = { protein: Math.round(people * dailyGm * 0.21 * 10) / 10, kcal: Math.round(people * dailyGm * 5.87) };
  return { totalGm, packs, perPerson, home };
}

/** Pack list (500s first) split across the suggested grades: half each, the extra pack to the first grade. */
export function splitPacks(packs: { big: number; small: number }, grades: string[]): { grade: string; size: '500 gm' | '350 gm'; qty: number }[] {
  const list: ('500 gm' | '350 gm')[] = [...Array(packs.big).fill('500 gm'), ...Array(packs.small).fill('350 gm')];
  const out = new Map<string, { grade: string; size: '500 gm' | '350 gm'; qty: number }>();
  list.forEach((size, i) => {
    const grade = grades[i % grades.length];
    const key = `${grade}|${size}`;
    const row = out.get(key) ?? { grade, size, qty: 0 };
    row.qty++;
    out.set(key, row);
  });
  return [...out.values()];
}

export const SUGGESTION: Record<Purpose, { label: string; grades: string[]; why: string }> = {
  snacking: { label: 'Snacking', grades: ['w240-medium-cashews'], why: 'The everyday all-rounder. W180 if you want a treat.' },
  cooking: { label: 'Cooking', grades: ['w320-regular-cashews'], why: 'Great for curries, sweets and pastes. 2 Splits work too.' },
  gifting: { label: 'Gifting', grades: ['w180-jumbo-cashews'], why: 'Our biggest whole cashew.' },
  mix: { label: 'A bit of everything', grades: ['w240-medium-cashews', '2-splits-cashews'], why: 'Snack on one, cook with the other.' },
};
