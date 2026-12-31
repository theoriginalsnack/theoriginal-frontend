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
