import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { mediaUrl } from '../lib/env';
import { LABEL_NUTRITION, type Nutrition } from '../lib/packPlan';

/**
 * Store-wide settings the owner edits in Admin → Settings (GET /api/publicproduct/settings).
 * Nothing about tax, delivery or site images is hard-coded in the storefront; these are the
 * fallbacks used only until the first response arrives.
 */
export interface StoreSettings {
  /** GST percentage, e.g. 5. */
  gstRate: number;
  /** true: listed prices already include GST (nothing added at checkout). false: GST added on top. */
  pricesIncludeGst: boolean;
  /** Items worth this much (before coupon, TO Box and coins) ship free (0 = no threshold). Below it the shipping mode applies. */
  freeShippingAbove: number;
  /** "FREE" or "COURIER_RATE" (live courier rate for the PIN code). */
  shippingFeeMode: 'FREE' | 'COURIER_RATE';
  /** Pack label facts for the Pack Calculator. */
  nutrition: Nutrition;
  /** Images for fixed site slots, uploaded in Admin → Settings. Keys: homeWhy. Values are absolute URLs or null. */
  images: Record<string, string | null>;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  gstRate: 5,
  pricesIncludeGst: true,
  freeShippingAbove: 1500,
  shippingFeeMode: 'COURIER_RATE',
  nutrition: LABEL_NUTRITION,
  images: {},
};

export const STORE_SETTINGS_KEY = ['store-settings'] as const;

export function useStoreSettings(): StoreSettings {
  const q = useQuery({
    queryKey: STORE_SETTINGS_KEY,
    queryFn: async () => {
      const s = await api<Partial<StoreSettings>>('/publicproduct/settings');
      const images = Object.fromEntries(Object.entries(s.images ?? {}).map(([k, v]) => [k, mediaUrl(v ?? null) ?? null]));
      return { ...DEFAULT_SETTINGS, ...s, images } as StoreSettings;
    },
    staleTime: 5 * 60_000,
  });
  return q.data ?? DEFAULT_SETTINGS;
}

/** Short tax line for a price: "Inc. GST" or "+ GST". */
export const taxNote = (s: StoreSettings) => (s.pricesIncludeGst ? 'Inc. GST' : '+ GST');

/** Delivery line, e.g. "Free delivery on orders from ₹1,500". Empty when there is no threshold. */
export const deliveryNote = (s: StoreSettings) =>
  s.shippingFeeMode === 'FREE'
    ? 'Free delivery'
    : s.freeShippingAbove > 0
      ? `Free delivery on orders from ₹${s.freeShippingAbove.toLocaleString('en-IN')}`
      : '';

/** Plain-language price terms for help pages, e.g. ["Prices include GST.", "Free delivery when …"]. */
export function priceTerms(s: StoreSettings): string[] {
  const tax = s.pricesIncludeGst ? 'Prices include GST.' : 'GST is added at checkout.';
  const delivery =
    s.shippingFeeMode === 'FREE'
      ? 'Delivery is free.'
      : s.freeShippingAbove > 0
        ? `Free delivery when your items come to ₹${s.freeShippingAbove.toLocaleString('en-IN')} or more, even after a coupon or TO Coins. Below that, the courier charge for your PIN code is shown before you pay.`
        : 'The courier charge for your PIN code is shown before you pay.';
  return [tax, delivery];
}
