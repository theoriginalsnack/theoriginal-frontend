/**
 * Editable configuration for <TOBox />.
 * Box limit, discount rule, WhatsApp number and display strings live here.
 * Products, pack sizes, prices and stock come from Admin → Products (see src/data/boxProducts.ts).
 */

/** Pack weight in grams. */
export type PackSizeGm = number;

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
    boxFullMessage: string;
    needMoreLabel: string;
    needMoreMessage: string;
    confirmationText: string;
    viewCartLabel: string;
    addToCartLabel: string;
    buyNowLabel: string;
    emptyBoxHint: string;
  };
}

export interface BoxPack {
  gm: PackSizeGm;
  price: number;
  /** Price before a discount (same as price when there is none). */
  mrp: number;
  variantId: string;
  inStock: boolean;
}

export interface BoxProduct {
  id: string;
  name: string;
  /** Photos and their description, from Admin → Products. */
  gallery: string[];
  imageAlt: string;
  packs: BoxPack[];
}

export interface BoxCartLine {
  productId: string;
  packGm: PackSizeGm;
  quantity: number;
  unitPrice: number;
}

export const BOX: BoxConfig = {
  maxGrams: 2000, // PLACEHOLDER — confirm real box weight limit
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
    boxFullMessage: 'Box full',
    needMoreLabel: 'Need more? Ask on WhatsApp',
    needMoreMessage: 'Hi, I want a bigger TO Box',
    confirmationText: 'Your TO Box is in the cart.',
    viewCartLabel: 'View cart',
    addToCartLabel: 'Add to cart',
    buyNowLabel: 'Buy now',
    emptyBoxHint: 'Tap a pouch to start packing your box.',
  },
};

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
