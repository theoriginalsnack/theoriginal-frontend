export type SizeKey = 'W180' | 'W240' | 'W320' | 'Skinny' | 'Splits';
export type WholeSizeKey = 'W180' | 'W240' | 'W320';
export type OtherTypeKey = 'Skinny' | 'Splits';

export interface WholeSizeSpec {
  group: 'whole';
  count: number;
  tolerance: number;
  gramsEach: number;
  line: string;
  detail: string;
  best: string;
  file: string;
}

export interface OtherTypeSpec {
  group: 'type';
  line: string;
  detail: string;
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
    line: "450 gm ≈ 180 cashews (±10). That's W180.",
    detail: 'The biggest bite. About 2.5 gm each.',
    best: 'Best for: gifting, premium snacking',
    file: 'cashew_w180.webp',
  },
  W240: {
    group: 'whole',
    count: 240,
    tolerance: 10,
    gramsEach: 1.9,
    line: "450 gm ≈ 240 cashews (±10). That's W240.",
    detail: 'Perfectly sized. About 1.9 gm each.',
    best: 'Best for: everyday snacking, gifting',
    file: 'cashew_w240.webp',
  },
  W320: {
    group: 'whole',
    count: 320,
    tolerance: 10,
    gramsEach: 1.4,
    line: "450 gm ≈ 320 cashews (±10). That's W320.",
    detail: 'Smaller, lighter. About 1.4 gm each.',
    best: 'Best for: curries, sweets, daily munching',
    file: 'cashew_w320.webp',
  },
  Skinny: {
    group: 'type',
    line: 'Skinny: the thin brown skin stays on.',
    detail: 'Same cashew, peeled less. A type, not a size, so no W number.',
    best: 'Best for: snacking with a little extra bite',
    file: 'cashew_skinny.webp',
  },
  Splits: {
    group: 'type',
    line: 'Splits: kernels split into halves.',
    detail: 'Same Palasa cashew, split in two. A cut, not a size, so no W number.',
    best: 'Best for: sweets, gravies, blends',
    file: 'cashew_splits.webp',
  },
};

export const TOTAL_GRAMS = 450;

export const WHOLE_SIZE_KEYS: readonly WholeSizeKey[] = ['W180', 'W240', 'W320'] as const;
export const OTHER_TYPE_KEYS: readonly OtherTypeKey[] = ['Skinny', 'Splits'] as const;

export const SLOTH_LINES: Record<SizeKey, string> = {
  W180: 'Fewer, bigger bites. Worth the wait.',
  W240: 'The balanced one. Lazy-approved.',
  W320: 'More pieces, smaller bites. Perfect for sweets.',
  Skinny: 'Same cashew, a little extra jacket.',
  Splits: 'Broken on purpose. Perfect for blends.',
};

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
  weightCountMs: 1600,
  countAnimMs: 1400,
  trayEntranceMs: 1400,
  trayFadeOutMs: 300,
  splitsDriftMs: 900,
  sliderNudgeMs: 1400,
} as const;

export const KNOW_YOUR_SIZES_COPY = {
  tagline: 'THE ORIGINAL · PALASA',
  heading: 'KNOW YOUR SIZES',
  subline: 'Same 450 gm. Smaller number, bigger cashew.',
  wholeGroupLabel: 'WHOLE SIZES',
  otherGroupLabel: 'OTHER TYPES',
  countLabel: 'cashews in 450 gm',
  skinnyTypeLabel: 'A type, not a size — no W number',
  splitsTypeLabel: 'A cut, not a size — no W number',
  skinnyLeftCaption: 'WITH SKIN',
  skinnyRightCaption: 'PEELED',
  splitsCaption: '1 whole kernel = 2 splits',
  skinnyCashewAlt: 'Whole Palasa cashew with thin natural brown skin on',
  peeledCashewAlt: 'Peeled whole white Palasa cashew',
  wholeCashewAlt: 'One whole Palasa cashew kernel',
  splitHalfLeftAlt: 'Left half of a split Palasa cashew kernel',
  splitHalfRightAlt: 'Right half of a split Palasa cashew kernel',
  ctaLabel: 'Shop Now',
  shopUrl: '/products',
  footnote: 'Counts are approximate (±10) and vary by batch. Images are illustrative. 🦥',
} as const;
