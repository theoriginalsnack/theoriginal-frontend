/**
 * Editable configuration for <TOBox />.
 * Box limit, discount rule, WhatsApp number and display strings live here.
 * Products, pack sizes, prices and stock come from Admin → Products (see src/data/boxProducts.ts).
 * The discount is the store-wide TO Box weight tier (src/lib/toBox.ts), the same rule the cart and checkout charge.
 */
import { applyToBox, boxProgress } from '../lib/toBox.ts';

/** Pack weight in grams. */
export type PackSizeGm = number;

export interface BoxDiscountConfig {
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
  // ponytail: no real box limit any more (tiers go past 5 kg); this only stops a runaway tap-fest. Bigger: WhatsApp.
  maxGrams: 25000,
  discount: { label: 'TO Box' },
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
    needMoreLabel: 'Bulk order? Ask on WhatsApp',
    needMoreMessage: 'Hi, I want to order a large TO Box',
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
  /** TO Box tier for this weight, e.g. 10 (%). */
  percent: number;
  discountAmount: number;
  finalSubtotal: number;
  remainingGrams: number;
  /** Next tier, if any: its percent and the weight to go past. */
  nextPercent: number | null;
  overGrams: number;
}

/** Compute live box weight, subtotal and the TO Box weight-tier discount (same maths as the cart). */
export function computeBoxTotals(lines: readonly BoxCartLine[], config: BoxConfig = BOX): BoxTotals {
  const totalPacks = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const box = applyToBox(lines.map((l) => ({ quantity: l.quantity, price: l.unitPrice, grams: l.packGm })));
  const progress = boxProgress(box.grams);
  const discountAmount = box.boxDiscount;

  return {
    totalGrams: box.grams,
    totalPacks,
    subtotal,
    discountApplied: discountAmount > 0,
    percent: Math.round(box.rate * 100),
    discountAmount,
    finalSubtotal: Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100),
    remainingGrams: Math.max(0, config.maxGrams - box.grams),
    nextPercent: progress.nextRate ? Math.round(progress.nextRate * 100) : null,
    overGrams: progress.overGrams,
  };
}

/** Whether adding a single pack of `packGm` stays within `maxGrams`. */
export function canFitPack(currentGrams: number, packGm: number, maxGrams: number = BOX.maxGrams): boolean {
  return currentGrams + packGm <= maxGrams;
}
