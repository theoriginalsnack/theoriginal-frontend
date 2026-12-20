export type SizeKey = 'W180' | 'W240' | 'W320' | 'Skinny' | 'Splits';
export type WholeSizeKey = 'W180' | 'W240' | 'W320';
export type OtherTypeKey = 'Skinny' | 'Splits';

export interface WholeSizeSpec {
  group: 'whole';
  count: number;
  tolerance: number;
  gramsEach: number;
  detail: string;
  best: string;
  file: string;
}

export interface OtherTypeSpec {
  group: 'type';
  line: string;
  best: string;
  file: string;
}

export type SizeSpec = WholeSizeSpec | OtherTypeSpec;

export const SIZES: Record<SizeKey, SizeSpec> = {
  W180: {
    group: 'whole',
    count: 180,
    tolerance: 10,
    gramsEach: 2.5,
    detail: 'Biggest, about 2.5 gm each',
    best: 'Best for: gifting, premium snacking',
    file: 'cashew_w180.webp',
  },
  W240: {
    group: 'whole',
    count: 240,
    tolerance: 10,
    gramsEach: 1.9,
    detail: 'Medium, about 1.9 gm each',
    best: 'Best for: everyday snacking, gifting',
    file: 'cashew_w240.webp',
  },
  W320: {
    group: 'whole',
    count: 320,
    tolerance: 10,
    gramsEach: 1.4,
    detail: 'Smaller, about 1.4 gm each',
    best: 'Best for: curries, sweets, daily munching',
    file: 'cashew_w320.webp',
  },
  Skinny: {
    group: 'type',
    line: 'A whole cashew with its thin brown skin left on.',
    best: 'Best for: snacking with a little extra bite',
    file: 'cashew_skinny.webp',
  },
  Splits: {
    group: 'type',
    line: 'The same cashew, split into two halves.',
    best: 'Best for: sweets, gravies, blends',
    file: 'cashew_splits.webp',
  },
};

/** Which cashew picture belongs to a product, from its grade key in Admin ("w240" → W240). */
export const sizeKeyFor = (gradeKey: string): SizeKey | undefined =>
  (Object.keys(SIZES) as SizeKey[]).find((k) => k.toLowerCase() === gradeKey.trim().toLowerCase());

export const WHOLE_SIZE_KEYS: readonly WholeSizeKey[] = ['W180', 'W240', 'W320'] as const;
export const OTHER_TYPE_KEYS: readonly OtherTypeKey[] = ['Skinny', 'Splits'] as const;

export const CASHEW_DIMENSIONS: Record<SizeKey, { width: number; height: number }> = {
  W180: { width: 400, height: 526 },
  W240: { width: 346, height: 441 },
  W320: { width: 305, height: 397 },
  Skinny: { width: 305, height: 444 },
  Splits: { width: 268, height: 425 },
};

export const KNOW_YOUR_SIZES_ASSETS = {
  basePath: '/know-sizes',
} as const;

/** Editable tray packing & animation parameters (slow, soft, deterministic). */
export const TRAY_CONFIG = {
  cellScale: 0.95, // cellSize = sqrt(trayArea / N) * 0.95
  jitterFactor: 0.18, // subtle natural scatter inside each cell
  scaleMin: 0.94,
  scaleMax: 1.06,
  staggerBatches: 12,
  countAnimMs: 1400,
  trayEntranceMs: 1400,
  trayFadeOutMs: 300,
  splitsDriftMs: 900,
  sliderNudgeMs: 1400,
} as const;

export const KNOW_YOUR_SIZES_COPY = {
  heading: 'Know your sizes',
  subline: 'The number is the count. We weigh one pound (450 gm) and count the cashews: 180 cashews is W180, 240 is W240.',
  pound: 'in one pound (450 gm)',
  wholeGroupLabel: 'Whole cashew sizes',
  rule: 'Fewer cashews in a pound means each one is bigger.',
  otherGroupLabel: 'Not a size, so no number:',
  skinnyLeftCaption: 'WITH SKIN',
  skinnyRightCaption: 'PEELED',
  splitsCaption: '1 whole kernel = 2 splits',
  skinnyCashewAlt: 'Whole Palasa cashew with thin natural brown skin on',
  peeledCashewAlt: 'Peeled whole white Palasa cashew',
  wholeCashewAlt: 'One whole Palasa cashew kernel',
  splitHalfLeftAlt: 'Left half of a split Palasa cashew kernel',
  splitHalfRightAlt: 'Right half of a split Palasa cashew kernel',
  ctaLabel: 'Shop cashews',
  shopUrl: '/products',
  footnote: 'Counts are approximate (±10) and vary by batch.',
} as const;
