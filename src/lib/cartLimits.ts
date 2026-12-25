/** Packs of one size a shopper may hold, when the pack sets no maximum of its own. */
export const DEFAULT_MAX_PACKS = 20;

export interface StockInfo {
  available: number;
  inStock: boolean;
  maxQty: number | null;
}

/**
 * Most packs of this size one bag may hold: the pack's maximum, and never more than is in stock.
 * In stock with nothing available means backorders are allowed, so only the maximum applies.
 */
export function maxPacks(opt: StockInfo): number {
  if (!opt.inStock) return 0;
  const cap = opt.maxQty && opt.maxQty > 0 ? Math.floor(opt.maxQty) : DEFAULT_MAX_PACKS;
  return opt.available > 0 ? Math.min(cap, Math.floor(opt.available)) : cap;
}

/** How many of `wanted` more packs fit next to the `inBag` already there. */
export function packsThatFit(opt: StockInfo, inBag: number, wanted: number): number {
  return Math.max(0, Math.min(wanted, maxPacks(opt) - inBag));
}

/** The shopper-facing reason a bag can't take more of this size. */
export function limitMessage(opt: StockInfo): string {
  const max = maxPacks(opt);
  if (max === 0) return 'This pack is out of stock.';
  return opt.available > 0 && opt.available === max ? `Only ${max} left in stock.` : `You can buy up to ${max} of this pack.`;
}
