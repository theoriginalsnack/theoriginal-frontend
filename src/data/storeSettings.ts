import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { mediaUrl } from '../lib/env';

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
  /** Orders at or above this value ship free (0 = no threshold). Below it the shipping mode applies. */
  freeShippingAbove: number;
  /** "FREE" or "COURIER_RATE" (live courier rate for the PIN code). */
  shippingFeeMode: 'FREE' | 'COURIER_RATE';
  /** Images for fixed site slots, uploaded in Admin → Settings. Keys: homeWhy. Values are absolute URLs or null. */
  images: Record<string, string | null>;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  gstRate: 5,
  pricesIncludeGst: true,
  freeShippingAbove: 1500,
  shippingFeeMode: 'COURIER_RATE',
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

/** Short tax line for a price: "Incl. 5% GST" or "+ 5% GST". */
export const taxNote = (s: StoreSettings) => (s.pricesIncludeGst ? `Incl. ${s.gstRate}% GST` : `+ ${s.gstRate}% GST`);

/** Delivery line, e.g. "Free delivery on orders above ₹1,500". Empty when there is no threshold. */
export const deliveryNote = (s: StoreSettings) =>
  s.shippingFeeMode === 'FREE'
    ? 'Free delivery'
    : s.freeShippingAbove > 0
      ? `Free delivery on orders above ₹${s.freeShippingAbove.toLocaleString('en-IN')}`
      : '';

/** Plain-language price terms for help pages, e.g. ["Prices include 5% GST.", "Free delivery on orders above ₹1,500. …"]. */
export function priceTerms(s: StoreSettings): string[] {
  const tax = s.pricesIncludeGst ? `Prices include ${s.gstRate}% GST.` : `${s.gstRate}% GST is added at checkout.`;
  const delivery =
    s.shippingFeeMode === 'FREE'
      ? 'Delivery is free.'
      : s.freeShippingAbove > 0
        ? `Free delivery on orders above ₹${s.freeShippingAbove.toLocaleString('en-IN')}. Below that, the courier charge for your PIN code is shown before you pay.`
        : 'The courier charge for your PIN code is shown before you pay.';
  return [tax, delivery];
}
