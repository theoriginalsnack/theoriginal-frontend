import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { applyToBox } from '../lib/toBox';
import { gramsOf } from '../lib/packPlan';
import { useStoreSettings } from '../data/storeSettings';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ORDERS_OPEN, ORDERS_PAUSED_MESSAGE, mediaUrl } from '../lib/env';
import { limitMessage, maxPacks, packsThatFit } from '../lib/cartLimits';
import { api, errorMessage } from '../lib/api';
import { useAuth } from './AuthContext';
import { useCatalog, allOptions } from '../data/catalog';

/**
 * The shopping bag.
 *
 * Signed out: lines live in this browser (localStorage) as { variantId, quantity }; names, sizes and
 * prices are looked up in the live catalog, so they're never stale.
 * Signed in:  the server cart is the source of truth (prices, coupon, totals all come from the API).
 * On sign-in the browser bag is merged into the server cart (POST /cart/sync) and cleared.
 */

export interface CartLine {
  variantId: string;
  /** Product slug (route id). */
  productId: string;
  name: string;
  size: string;
  /** Grams in one pack (from the size label; 0 when unknown). Sets the TO Box tier. */
  grams: number;
  image: string;
  price: number;
  mrp: number;
  quantity: number;
  /** Units the store can still sell (null when unknown). */
  available: number | null;
}

interface ServerCart {
  id: string;
  items: {
    id: string;
    quantity: number;
    originalPrice: number;
    finalPrice: number;
    variant: { id: string; name: string | null; image: string | null; inventory: { available: number }[] };
  }[];
  summary: { itemCount: number; subtotal: number; boxDiscount?: number; toBox?: { packs: number; grams: number; rate: number }; gst?: number; gstIncluded?: boolean; gstRate?: number; discount: number; total: number; appliedCoupon: { id: string; code: string } | null };
}

interface ShopContextValue {
  cart: CartLine[];
  cartCount: number;
  /** Sum of line prices before coupon. */
  cartTotal: number;
  /** Coupon discount (server cart only). */
  discount: number;
  /** TO Box saving: the bag's weight sets 5% / 10% / 15% off (lib/toBox). */
  boxDiscount: number;
  /** GST on the discounted goods value: contained in the prices (gstIncluded) or added on top. */
  gst: number;
  gstIncluded: boolean;
  /** GST percentage, e.g. 5. */
  gstRate: number;
  /** Free-delivery threshold from Admin → Settings (0 = none), whether this bag qualifies, and how much is missing. */
  freeShippingAbove: number;
  freeDelivery: boolean;
  toFreeDelivery: number;
  /** Packs in the bag and complete TO Boxes. */
  packs: number;
  /** Cashew weight in the bag (grams) and the TO Box rate it earns (0.05 = 5%). */
  bagGrams: number;
  boxRate: number;
  /** What the customer pays. */
  payable: number;
  appliedCoupon: { id: string; code: string } | null;
  /** Server cart id (needed for coupon endpoints); null when signed out. */
  cartId: string | null;
  isCartLoading: boolean;
  /** Returns false (and shows a toast) when orders are paused or the request fails. */
  addToCart: (variantId: string, quantity?: number, openDrawer?: boolean) => Promise<boolean>;
  updateCartQty: (variantId: string, quantity: number) => Promise<void>;
  removeFromCart: (variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  /** Re-reads the server cart (after coupon changes or checkout). */
  refreshCart: () => Promise<void>;
  isCartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  /** Call before any buy/order action; returns false and shows a toast while orders are closed. */
  guardOrder: () => boolean;
  toastMessage: string;
  showToast: (message: string) => void;
}

const LOCAL_KEY = 'to_cart_v2';
type LocalLine = { variantId: string; quantity: number };

function readLocal(): LocalLine[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((l): l is LocalLine => typeof l?.variantId === 'string' && Number.isInteger(l?.quantity) && l.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

function writeLocal(lines: LocalLine[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(lines));
  } catch {
    /* storage unavailable: the bag just won't persist */
  }
}

const CART_QUERY_KEY = ['cart'] as const;

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();
  const catalog = useCatalog();
  const queryClient = useQueryClient();

  const [localLines, setLocalLines] = useState<LocalLine[]>(readLocal);
  useEffect(() => writeLocal(localLines), [localLines]);

  const serverCart = useQuery({
    queryKey: [...CART_QUERY_KEY, user?.id],
    queryFn: () => api<ServerCart>('/cart'),
    enabled: isLoggedIn,
  });
  const setServerCart = useCallback(
    (cart: ServerCart) => queryClient.setQueryData([...CART_QUERY_KEY, user?.id], cart),
    [queryClient, user?.id],
  );

  // ── Toast ──────────────────────────────────────────────────────────
  const [toastMessage, setToastMessage] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const showToast = useCallback((message: string) => {
    clearTimeout(toastTimer.current);
    setToastMessage(message);
    toastTimer.current = setTimeout(() => setToastMessage(''), 3500);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const guardOrder = useCallback(() => {
    if (ORDERS_OPEN) return true;
    showToast(ORDERS_PAUSED_MESSAGE);
    return false;
  }, [showToast]);

  // ── Merge the browser bag into the account on sign-in ─────────────────
  const syncedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!user) {
      syncedFor.current = null;
      return;
    }
    if (syncedFor.current === user.id) return;
    syncedFor.current = user.id;
    const pending = readLocal();
    if (pending.length === 0) return;
    api<ServerCart>('/cart/sync', { method: 'POST', body: { items: pending } })
      .then((cart) => {
        setServerCart(cart);
        setLocalLines([]);
      })
      .catch((err) => showToast(`We couldn't move your bag to your account: ${errorMessage(err)}`));
  }, [user, setServerCart, showToast]);

  // ── Drawer ─────────────────────────────────────────────────────────
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const openCartDrawer = useCallback(() => setIsCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setIsCartDrawerOpen(false), []);

  // ── Lines ──────────────────────────────────────────────────────────
  const describe = useCallback(
    (variantId: string) => {
      const product = catalog.getByVariantId(variantId);
      const option = product ? allOptions(product).find((o) => o.variantId === variantId) : undefined;
      const grade = product?.hasGradeCustomization
        ? Object.entries(product.gradeOptions ?? {}).find(([, opts]) => opts.some((o) => o.variantId === variantId))?.[0]
        : undefined;
      return { product, option, grade };
    },
    [catalog],
  );

  const cart = useMemo<CartLine[]>(() => {
    if (isLoggedIn) {
      return (serverCart.data?.items ?? []).map((item) => {
        const { product, option, grade } = describe(item.variant.id);
        return {
          variantId: item.variant.id,
          productId: product?.id ?? '',
          name: product?.name ?? item.variant.name ?? 'Product',
          size: [grade, option?.size].filter(Boolean).join(' · ') || (item.variant.name ?? ''),
          grams: gramsOf(option?.size ?? item.variant.name ?? '') ?? 0,
          image: product?.image ?? mediaUrl(item.variant.image) ?? '/assets/pouch.webp',
          price: item.finalPrice,
          mrp: item.originalPrice,
          quantity: item.quantity,
          available: item.variant.inventory.reduce((n, inv) => n + inv.available, 0),
        };
      });
    }
    return localLines.flatMap((line) => {
      const { product, option, grade } = describe(line.variantId);
      if (!product || !option) return []; // product removed from the catalog
      return [
        {
          variantId: line.variantId,
          productId: product.id,
          name: product.name,
          size: [grade, option.size].filter(Boolean).join(' · '),
          grams: gramsOf(option.size) ?? 0,
          image: product.image,
          price: option.price,
          mrp: option.mrp,
          quantity: line.quantity,
          available: option.available,
        },
      ];
    });
  }, [isLoggedIn, serverCart.data, localLines, describe]);

  const serverItemId = useCallback(
    (variantId: string) => serverCart.data?.items.find((i) => i.variant.id === variantId)?.id,
    [serverCart.data],
  );

  const { refetch: refetchServerCart } = serverCart;
  const run = useCallback(
    async (action: () => Promise<ServerCart | null>) => {
      try {
        // Some replies carry no cart (removing an item); read it again instead of showing an empty bag.
        const next = await action();
        if (next?.items) setServerCart(next);
        else await refetchServerCart();
        return true;
      } catch (err) {
        showToast(errorMessage(err));
        await refetchServerCart();
        return false;
      }
    },
    [setServerCart, showToast, refetchServerCart],
  );

  const addToCart = useCallback(
    async (variantId: string, quantity = 1, openDrawer = true) => {
      if (!guardOrder()) return false;
      let ok = true;
      if (isLoggedIn) {
        ok = await run(() => api<ServerCart>('/cart/items', { method: 'POST', body: { variantId, quantity } }));
      } else {
        // The server checks stock and the pack maximum for an account's bag; a guest's bag is checked here.
        const option = describe(variantId).option;
        const inBag = localLines.find((l) => l.variantId === variantId)?.quantity ?? 0;
        const fits = option ? packsThatFit(option, inBag, quantity) : quantity;
        if (fits <= 0) {
          showToast(option ? limitMessage(option) : 'This pack is no longer available.');
          return false;
        }
        if (fits < quantity && option) showToast(`${limitMessage(option)} Your bag now has ${inBag + fits}.`);
        setLocalLines((prev) => {
          const existing = prev.find((l) => l.variantId === variantId);
          return existing
            ? prev.map((l) => (l.variantId === variantId ? { ...l, quantity: l.quantity + fits } : l))
            : [...prev, { variantId, quantity: fits }];
        });
      }
      const path = window.location.pathname;
      if (ok && openDrawer && !path.startsWith('/cart') && !path.startsWith('/checkout')) setIsCartDrawerOpen(true);
      return ok;
    },
    [guardOrder, isLoggedIn, run, describe, localLines, showToast],
  );

  const updateCartQty = useCallback(
    async (variantId: string, quantity: number) => {
      const qty = Math.max(1, Math.floor(quantity));
      if (isLoggedIn) {
        const id = serverItemId(variantId);
        if (id) await run(() => api<ServerCart>(`/cart/items/${id}`, { method: 'PUT', body: { quantity: qty } }));
      } else {
        const option = describe(variantId).option;
        const max = option ? maxPacks(option) : qty;
        if (option && qty > max) showToast(limitMessage(option));
        const next = option ? Math.max(1, Math.min(qty, max)) : qty;
        setLocalLines((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, quantity: next } : l)));
      }
    },
    [isLoggedIn, serverItemId, run, describe, showToast],
  );

  const removeFromCart = useCallback(
    async (variantId: string) => {
      if (isLoggedIn) {
        await run(() => api<ServerCart | null>(`/cart/items/variant/${variantId}`, { method: 'DELETE' }));
      } else {
        setLocalLines((prev) => prev.filter((l) => l.variantId !== variantId));
      }
    },
    [isLoggedIn, run],
  );

  const clearCart = useCallback(async () => {
    if (isLoggedIn) {
      try {
        await api('/cart', { method: 'DELETE' });
      } finally {
        await refetchServerCart();
      }
    } else {
      setLocalLines([]);
    }
  }, [isLoggedIn, refetchServerCart]);

  const refreshCart = useCallback(async () => {
    if (isLoggedIn) await refetchServerCart();
  }, [isLoggedIn, refetchServerCart]);

  const settings = useStoreSettings();
  const summary = serverCart.data?.summary;
  const cartCount = cart.reduce((n, l) => n + l.quantity, 0);
  const cartTotal = isLoggedIn ? summary?.subtotal ?? 0 : cart.reduce((n, l) => n + l.price * l.quantity, 0);
  const discount = isLoggedIn ? summary?.discount ?? 0 : 0;
  // Server cart says what will be charged; the guest bag previews it with the same rule.
  const guestBox = applyToBox(cart.map((l) => ({ quantity: l.quantity, price: l.price, grams: l.grams })));
  const boxDiscount = isLoggedIn ? summary?.boxDiscount ?? 0 : guestBox.boxDiscount;
  const goods = Math.max(0, cartTotal - boxDiscount - discount);
  const useServer = isLoggedIn && summary?.gst != null;
  const gstIncluded = useServer && summary?.gstIncluded != null ? summary.gstIncluded : settings.pricesIncludeGst;
  const gstRate = useServer && summary?.gstRate != null ? summary.gstRate : settings.gstRate;
  const r = gstRate / 100;
  const gst = useServer ? summary!.gst! : Math.round((gstIncluded ? goods - goods / (1 + r) : goods * r) * 100) / 100;
  const payable = Math.round((gstIncluded ? goods : goods + gst) * 100) / 100;
  // Same rule as the backend shipping quote: the items alone decide, so a coupon, TO Box or coins never takes free delivery away.
  const freeShippingAbove = settings.freeShippingAbove;
  const freeDelivery = settings.shippingFeeMode === 'FREE' || (freeShippingAbove > 0 && cartTotal >= freeShippingAbove);
  const toFreeDelivery = freeDelivery || freeShippingAbove <= 0 ? 0 : Math.round((freeShippingAbove - cartTotal) * 100) / 100;

  const value: ShopContextValue = {
    cart,
    cartCount,
    cartTotal,
    discount,
    boxDiscount,
    gst,
    gstIncluded,
    gstRate,
    freeShippingAbove,
    freeDelivery,
    toFreeDelivery,
    packs: cartCount,
    bagGrams: isLoggedIn && summary?.toBox ? summary.toBox.grams : guestBox.grams,
    boxRate: isLoggedIn && summary?.toBox ? summary.toBox.rate : guestBox.rate,
    payable,
    appliedCoupon: summary?.appliedCoupon ?? null,
    cartId: serverCart.data?.id ?? null,
    // Until the session is known a signed-in shopper looks like a guest with an empty bag.
    isCartLoading: authLoading || catalog.isLoading || (isLoggedIn && serverCart.isPending),
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    refreshCart,
    isCartDrawerOpen,
    openCartDrawer,
    closeCartDrawer,
    guardOrder,
    toastMessage,
    showToast,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider
export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}
