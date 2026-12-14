/**
 * Editable configuration for <TOBox />.
 * Every limit, pack size, price, discount rule, WhatsApp number, and display string lives here.
 * Prices are per pack in INR, excluding GST. Never invent or alter prices outside this config.
 */

export type PackSizeGm = 350 | 500;

export interface BoxDiscountRule {
  type: 'minGrams' | 'minPacks';
  value: number;
}

export interface BoxDiscountConfig {
  enabled: boolean;
  percent: number;
  rule: BoxDiscountRule;
  label: string;
}

export interface BoxConfig {
  maxGrams: number;
  packSizes: readonly PackSizeGm[];
  defaultPack: PackSizeGm;
  gstPercent: number;
  discount: BoxDiscountConfig;
  whatsapp: string;
  maxVisiblePouches: number;
  carton: {
    open: string;
    front: string;
    lid: string;
  };
  copy: {
    eyebrow: string;
    title: string;
    subline: string;
    gstNote: string;
    boxFullMessage: string;
    needMoreLabel: string;
    needMoreMessage: string;
    skinnyPriceLabel: string;
    skinnyCtaLabel: string;
    skinnyMessage: string;
    confirmationText: string;
    viewCartLabel: string;
    addToCartLabel: string;
    buyNowLabel: string;
    emptyBoxHint: string;
  };
}

export interface BoxProduct {
  id: string;
  name: string;
  tag: string;
  prices: Record<PackSizeGm, number> | null;
  pouch: Partial<Record<PackSizeGm, string>>;
}

export interface BoxCartLine {
  productId: string;
  packGm: PackSizeGm;
  quantity: number;
  unitPrice: number;
}

export const BOX: BoxConfig = {
  maxGrams: 2000, // PLACEHOLDER — confirm real box weight limit
  packSizes: [350, 500], // gm, one toggle applies to the whole shelf
  defaultPack: 500,
  gstPercent: 5,
  discount: {
    enabled: false,
    percent: 15,
    rule: { type: 'minGrams', value: 1000 },
    label: 'Combo offer',
  }, // OFF until the rule is confirmed
  whatsapp: '916302009886',
  maxVisiblePouches: 8,
  carton: {
    open: '/to-box/carton-open.webp',
    front: '/to-box/carton-front.webp',
    lid: '/to-box/carton-lid.webp',
  },
  copy: {
    eyebrow: 'TO BOX',
    title: 'Pack your own TO Box.',
    subline: 'Pick your pouches. Watch them drop in.',
    gstNote: '+ 5% GST added at billing. Delivery extra.',
    boxFullMessage: 'Box full',
    needMoreLabel: 'Need more? Ask on WhatsApp',
    needMoreMessage: 'Hi, I want a bigger TO Box',
    skinnyPriceLabel: 'Price on request',
    skinnyCtaLabel: 'Ask on WhatsApp',
    skinnyMessage: 'Hi, I want to order Skinny cashews',
    confirmationText: 'Your TO Box is in the cart.',
    viewCartLabel: 'View cart',
    addToCartLabel: 'Add to cart',
    buyNowLabel: 'Buy now',
    emptyBoxHint: 'Tap a pouch to start packing your box.',
  },
};

export const PRODUCTS: readonly BoxProduct[] = [
  {
    id: 'w180',
    name: 'W180',
    tag: 'Jumbo',
    prices: { 500: 730, 350: 510 },
    pouch: { 500: '/to-box/pouch-w180-500.webp', 350: '/to-box/pouch-w180-350.webp' },
  },
  {
    id: 'w240',
    name: 'W240',
    tag: 'Medium',
    prices: { 500: 600, 350: 420 },
    pouch: { 500: '/to-box/pouch-w240-500.webp', 350: '/to-box/pouch-w240-350.webp' },
  },
  {
    id: 'w320',
    name: 'W320',
    tag: 'Regular',
    prices: { 500: 580, 350: 410 },
    pouch: { 500: '/to-box/pouch-w320-500.webp', 350: '/to-box/pouch-w320-350.webp' },
  },
  {
    id: 'splits',
    name: '2 Splits',
    tag: 'Splits',
    prices: { 500: 590, 350: 410 },
    pouch: { 500: '/to-box/pouch-splits-500.webp', 350: '/to-box/pouch-splits-350.webp' },
  },
  {
    id: 'skinny',
    name: 'Skinny',
    tag: 'With skin',
    prices: null,
    pouch: {},
  },
];

/** Format grams cleanly: show kg once 1000 gm or more (e.g. 1.35 kg, 2 kg), otherwise gm (e.g. 500 gm). */
export function formatBoxWeight(grams: number): string {
  const safe = Math.max(0, Math.round(grams));
  if (safe >= 1000) {
    const kg = Number((safe / 1000).toFixed(2));
    return `${kg} kg`;
  }
  return `${safe} gm`;
}

/** Format Indian Rupees with grouping (e.g. ₹1,730). */
export function formatBoxInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/** Build URL-encoded WhatsApp link from config phone number and message. */
export function buildBoxWhatsAppUrl(message: string, phone: string = BOX.whatsapp): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export interface BoxTotals {
  totalGrams: number;
  totalPacks: number;
  subtotal: number;
  discountApplied: boolean;
  discountAmount: number;
  finalSubtotal: number;
  remainingGrams: number;
}

/** Compute live box weight, subtotal, and optional combo discount. */
export function computeBoxTotals(lines: readonly BoxCartLine[], config: BoxConfig = BOX): BoxTotals {
  const totalGrams = lines.reduce((sum, l) => sum + l.packGm * l.quantity, 0);
  const totalPacks = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

  let discountApplied = false;
  if (config.discount.enabled && subtotal > 0) {
    if (config.discount.rule.type === 'minGrams') {
      discountApplied = totalGrams >= config.discount.rule.value;
    } else if (config.discount.rule.type === 'minPacks') {
      discountApplied = totalPacks >= config.discount.rule.value;
    }
  }

  const discountAmount = discountApplied
    ? Math.round(subtotal * (config.discount.percent / 100))
    : 0;
  const finalSubtotal = Math.max(0, subtotal - discountAmount);
  const remainingGrams = Math.max(0, config.maxGrams - totalGrams);

  return {
    totalGrams,
    totalPacks,
    subtotal,
    discountApplied,
    discountAmount,
    finalSubtotal,
    remainingGrams,
  };
}

/** Whether adding a single pack of `packGm` stays within `maxGrams`. */
export function canFitPack(currentGrams: number, packGm: number, maxGrams: number = BOX.maxGrams): boolean {
  return currentGrams + packGm <= maxGrams;
}
