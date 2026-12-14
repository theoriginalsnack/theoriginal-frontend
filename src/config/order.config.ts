export type PackSize = 350 | 500;
export type OriginHub = 'Palasa' | 'Hyderabad';

export interface MediaEntry {
  src: string;
  /** Optional MIME type, e.g. "video/webm", "video/mp4", "image/gif", "image/webp". */
  type?: string;
}

export interface OrderProduct {
  id: string;
  index: number;
  name: string;
  tag: string;
  blurb: string;
  /** Prices per pack in INR, excluding GST. Null means "Price on request". */
  prices: Record<PackSize, number> | null;
  /** Video (.webm, .mp4), GIF, or image entries. Empty array uses fallbackImg cleanly. */
  media: readonly MediaEntry[];
  fallbackImg: string;
}

export const PRODUCTS: readonly OrderProduct[] = [
  {
    id: 'w180',
    index: 1,
    name: 'W180',
    tag: 'Jumbo',
    blurb: 'The biggest bite.',
    prices: { 500: 730, 350: 510 },
    media: [],
    fallbackImg: '/know-sizes/cashew_w180.webp',
  },
  {
    id: 'w240',
    index: 2,
    name: 'W240',
    tag: 'Medium',
    blurb: 'Perfectly sized.',
    prices: { 500: 600, 350: 420 },
    media: [],
    fallbackImg: '/know-sizes/cashew_w240.webp',
  },
  {
    id: 'w320',
    index: 3,
    name: 'W320',
    tag: 'Regular',
    blurb: 'Smaller, lighter.',
    prices: { 500: 580, 350: 410 },
    media: [],
    fallbackImg: '/know-sizes/cashew_w320.webp',
  },
  {
    id: 'splits',
    index: 4,
    name: '2 Splits',
    tag: 'Splits',
    blurb: 'Split in two. Made for blends.',
    prices: { 500: 590, 350: 410 },
    media: [],
    fallbackImg: '/know-sizes/cashew_splits.webp',
  },
  {
    id: 'skinny',
    index: 5,
    name: 'Skinny',
    tag: 'With skin',
    blurb: 'The thin brown skin stays on.',
    prices: null,
    media: [],
    fallbackImg: '/know-sizes/cashew_skinny.webp',
  },
];

export const PACK_SIZES: readonly PackSize[] = [350, 500] as const;
export const DEFAULT_PACK: PackSize = 500;
export const QUANTITY_LIMITS = { min: 1, max: 20 } as const;

export const LAUNCH_OFFER: { enabled: boolean; percent: number; label: string } = {
  enabled: false,
  percent: 15,
  label: 'Launch offer: first 50 customers',
};

/** Intrinsic dimensions of fallbackImg cutouts so images reserve space without layout shift. */
export const FALLBACK_IMAGE_DIMENSIONS: Record<string, { width: number; height: number }> = {
  w180: { width: 400, height: 526 },
  w240: { width: 346, height: 441 },
  w320: { width: 305, height: 397 },
  splits: { width: 268, height: 425 },
  skinny: { width: 305, height: 444 },
};

/** Optional delivery estimate text. Default null = hidden. */
export const DELIVERY_DAYS: string | null = null;

export const ORDER_COPY = {
  eyebrow: 'Quick order',
  heading: 'Pick your grade. Order in seconds.',
  subline: 'Choose a grade, pick 350 gm or 500 gm, and head straight to checkout.',
  packLabel: 'Pack size',
  qtyLabel: 'Quantity',
  subtotalLabel: 'Subtotal',
  taxAndDeliveryNote: '+ 5% GST added at billing. Delivery extra.',
  priceOnRequest: 'Price on request',
  buyNowLabel: 'Buy now',
  addToBagLabel: 'Add to bag',
  whatsappSecondaryLabel: 'Order on WhatsApp',
  whatsappAskLabel: 'Ask on WhatsApp',
  whatsappPhone: '916302009886',
  scrollRoutePreview: {
    eyebrow: 'Dispatch route',
    origin: 'Palasa' as OriginHub,
    destinationCity: 'Bengaluru',
    showHub: true,
  },
} as const;

export const DELIVERY_COPY = {
  hubName: 'Hyderabad hub',
  packedText: (origin: string) => `Packed in ${origin}.`,
  onItsWayText: (city: string) => `On its way to ${city}.`,
  /** Optional custom marker path. Leave null to auto-check /order-media/delivery-vehicle.webp/.svg or use the gold pouch dot. */
  vehicleImageSrc: null as string | null,
  vehicleProbeOrder: [
    '/order-media/delivery-vehicle.webp',
    '/order-media/delivery-vehicle.svg',
  ] as readonly string[],
} as const;

/**
 * Returns the discounted unit price when LAUNCH_OFFER.enabled is true,
 * or the exact configured base price when disabled.
 */
export function getEffectivePrice(basePrice: number): number {
  if (!LAUNCH_OFFER.enabled || LAUNCH_OFFER.percent <= 0) return basePrice;
  return Math.round(basePrice * (1 - LAUNCH_OFFER.percent / 100));
}

/**
 * Formats an integer INR amount cleanly without decimals (e.g. 1460 -> "₹1,460").
 */
export function formatInrWhole(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/**
 * Builds the WhatsApp order link with URL-encoded product name, pack size, and quantity.
 */
export function buildWhatsAppOrderUrl(name: string, packGm: PackSize, qty: number): string {
  const encodedName = encodeURIComponent(name);
  const encodedPack = encodeURIComponent(String(packGm));
  const encodedQty = encodeURIComponent(String(qty));
  return `https://wa.me/${ORDER_COPY.whatsappPhone}?text=Hi%2C%20I%20want%20to%20order%20${encodedName}%2C%20${encodedPack}%20gm%2C%20${encodedQty}`;
}

/**
 * Origin dispatch rule:
 * - Andhra Pradesh -> Palasa
 * - Telangana and Bangalore / Bengaluru -> Hyderabad
 * - Other states default to Palasa (main hub)
 * Pass `override` to force a specific origin hub.
 */
export function originFor(
  state?: string | null,
  cityOrOverride?: string | null,
  override?: OriginHub,
): OriginHub {
  if (override) return override;
  if (cityOrOverride === 'Palasa' || cityOrOverride === 'Hyderabad') return cityOrOverride;

  const normState = (state ?? '').trim().toLowerCase();
  const normCity = (cityOrOverride ?? '').trim().toLowerCase();

  if (
    normState === 'telangana' ||
    normState === 'ts' ||
    normState === 'tg' ||
    normState.includes('telangana') ||
    normState.includes('bangalore') ||
    normState.includes('bengaluru') ||
    normCity.includes('bangalore') ||
    normCity.includes('bengaluru') ||
    normCity.includes('hyderabad')
  ) {
    return 'Hyderabad';
  }

  if (
    normState === 'andhra pradesh' ||
    normState === 'ap' ||
    normState.includes('andhra')
  ) {
    return 'Palasa';
  }

  return 'Palasa';
}

/**
 * Determines whether a route from `origin` to `destinationCity`/`destinationState`
 * passes through the Hyderabad hub (abstract intermediate node).
 */
export function shouldShowHyderabadHub(
  origin: OriginHub,
  destinationCity?: string | null,
  destinationState?: string | null,
): boolean {
  if (origin === 'Hyderabad') return false;
  const normState = (destinationState ?? '').trim().toLowerCase();
  const normCity = (destinationCity ?? '').trim().toLowerCase();
  if (normCity.includes('hyderabad')) return false;
  if (normState === 'andhra pradesh' || normState === 'ap' || normState.includes('andhra')) {
    return false;
  }
  return true;
}

/** SessionStorage key used to hand off destination city/state from Checkout to PaymentStatus. */
export const LAST_ORDER_DEST_KEY = 'to_last_order_dest';
