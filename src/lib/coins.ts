export interface CoinRules {
  enabled: boolean;
  earnPercent: number;
  redeemCapPercent: number;
  expiryDays: number;
  welcomeCoins: number;
  gstPercent: number;
  pricesIncludeGst: boolean;
}

/** Coins for a value before GST, rounded down. */
export const coinsForValue = (value: number, earnPercent: number) => Math.max(0, Math.floor((value * earnPercent) / 100 + 1e-6));

/** Preview for a bag at listed prices (the server decides the real number; same rule as its utils/coins-math). */
export const coinsForBag = (goods: number, r: CoinRules) =>
  coinsForValue(r.pricesIncludeGst ? goods / (1 + r.gstPercent / 100) : goods, r.earnPercent);

/**
 * What is paid for goods worth `goods` (after TO Box and coupon, before delivery) once `coins` come off. Coins come
 * off before GST, so with GST added on top the tax shrinks with them. Same rule as the backend (utils/coins-math bill).
 */
export function billAfterCoins(goods: number, coins: number, gstIncluded: boolean, gstRatePercent: number) {
  const after = Math.max(0, goods - coins);
  const r = gstRatePercent / 100;
  const gst = Math.round((gstIncluded ? after - after / (1 + r) : after * r) * 100) / 100;
  return { gst, payable: Math.round((gstIncluded ? after : after + gst) * 100) / 100 };
}
