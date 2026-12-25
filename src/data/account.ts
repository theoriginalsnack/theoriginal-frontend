import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { itemsOf, type ListReply } from '../lib/listReply';
import type { OrderCoins } from './coins';
import { useAuth } from '../context/AuthContext';

/** Customer account data: addresses, orders, returns, cancellations, wishlist. */

export interface Page<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number | null; totalPages: number | null; hasMore?: boolean; nextCursor: string | null };
}

// ── Addresses ───────────────────────────────────────────────────────────────

export interface Address {
  id: string;
  name: string | null;
  phoneNumber: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  addressType?: { id: string; name: string } | null;
}

export type AddressInput = Omit<Address, 'id' | 'addressType' | 'line2' | 'name' | 'phoneNumber'> & {
  line2?: string;
  name?: string;
  phoneNumber?: string;
};

export function useAddresses() {
  const { isLoggedIn, user } = useAuth();
  const qc = useQueryClient();
  const key = ['addresses', user?.id];
  const list = useQuery({
    queryKey: key,
    queryFn: async () => {
      const res = await api<Address[] | Page<Address>>('/addresses');
      return Array.isArray(res) ? res : res.items;
    },
    enabled: isLoggedIn,
  });
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['coins'] }); // an address can complete the profile
    return qc.invalidateQueries({ queryKey: ['addresses'] });
  };
  const create = useMutation({ mutationFn: (body: AddressInput) => api<Address>('/addresses', { method: 'POST', body }), onSuccess: invalidate });
  const update = useMutation({
    mutationFn: ({ id, ...body }: Partial<AddressInput> & { id: string }) => api<Address>(`/addresses/${id}`, { method: 'PUT', body }),
    onSuccess: invalidate,
  });
  const remove = useMutation({ mutationFn: (id: string) => api(`/addresses/${id}`, { method: 'DELETE' }), onSuccess: invalidate });
  return { addresses: list.data ?? [], isLoading: list.isPending && isLoggedIn, error: list.error, create, update, remove };
}

export const formatAddress = (a: Pick<Address, 'line1' | 'line2' | 'city' | 'state' | 'zipCode'>) =>
  [a.line1, a.line2, `${a.city}, ${a.state} ${a.zipCode}`].filter(Boolean).join(', ');

// ── Orders ──────────────────────────────────────────────────────────────────

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
export type ShipmentStatus =
  | 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED' | 'CANCELLATION_REQUESTED'
  | 'RETURN_REQUESTED' | 'RETURN_ACCEPTED' | 'RETURN_REJECTED' | 'RETURN_RECEIVED' | 'REFUNDED';

export interface ShipmentItem {
  id: string;
  quantity: number;
  status: ShipmentStatus;
  deliveryDate: string | null;
  orderItem: {
    id: string;
    price: string | number;
    paidAmount: string | number | null;
    totalPaid: string | number | null;
    productVariant: {
      id: string;
      name: string | null;
      sku: string;
      isRtAllowed?: boolean;
      isCancellationAllowed?: boolean;
      returnWindow?: number | null;
      product: { id: string; name: string; slug: string };
      media: { url: string }[];
    };
  };
}

export interface Shipment {
  id: string;
  status: ShipmentStatus;
  createdAt: string;
  totalAmount: string | number | null;
  shippingAddressSnapshot: Partial<Address> | null;
  shipmentItems: ShipmentItem[];
}

export interface Order {
  id: string;
  status: OrderStatus;
  totalAmount: string | number;
  createdAt: string;
  trackingUrl: string | null;
  coupon: { code: string } | null;
  coins?: OrderCoins | null;
  shipments: Shipment[];
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Awaiting payment',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being packed',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  CANCELLATION_REQUESTED: 'Cancellation requested',
  RETURN_REQUESTED: 'Return requested',
  RETURN_ACCEPTED: 'Return accepted',
  RETURN_REJECTED: 'Return declined',
  RETURN_RECEIVED: 'Return received',
  REFUNDED: 'Refunded',
  ACCEPTED: 'Accepted',
  REJECTED: 'Declined',
  APPROVED: 'Approved',
};

/** A shipment or item that is PENDING has been received and is waiting to be packed (not unpaid). */
export const SHIPMENT_STATUS_LABEL: Record<string, string> = { ...ORDER_STATUS_LABEL, PENDING: 'Order received' };

/** A return or cancellation request that is PENDING is waiting for the store to review it (not unpaid). */
export const REQUEST_STATUS_LABEL: Record<string, string> = { ...ORDER_STATUS_LABEL, PENDING: 'Under review' };

export function useMyOrders() {
  const { isLoggedIn, user } = useAuth();
  return useQuery({
    queryKey: ['orders', user?.id],
    queryFn: () => api<Page<Order>>('/orders', { query: { limit: 50 } }),
    enabled: isLoggedIn,
  });
}

export function useOrder(orderId: string | undefined) {
  const { isLoggedIn } = useAuth();
  return useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api<Order>(`/orders/${orderId}`),
    enabled: isLoggedIn && Boolean(orderId),
  });
}

export function useOrderActions() {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['orders'] });
    void qc.invalidateQueries({ queryKey: ['order'] });
    void qc.invalidateQueries({ queryKey: ['returns'] });
    void qc.invalidateQueries({ queryKey: ['cancellations'] });
  };
  const cancelOrder = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason?: string }) => api(`/orders/${orderId}/cancel`, { method: 'POST', body: { reason } }),
    onSuccess: refresh,
  });
  const requestCancellation = useMutation({
    mutationFn: (body: { shipmentId: string; shipmentItemIds: string[]; reason?: string }) => api('/cancellations', { method: 'POST', body }),
    onSuccess: refresh,
  });
  const requestReturn = useMutation({
    mutationFn: ({ images, ...payload }: { shipmentItemId: string; reason: string; refundMode: 'ORIGINAL_SOURCE' | 'STORE_COUPON'; upiId?: string; images: File[] }) => {
      const form = new FormData();
      form.append('payload', JSON.stringify(payload));
      images.forEach((f) => form.append('images', f));
      return api('/returns', { method: 'POST', body: form });
    },
    onSuccess: refresh,
  });
  const cancelReturn = useMutation({ mutationFn: (returnId: string) => api(`/returns/${returnId}/cancel`, { method: 'POST' }), onSuccess: refresh });
  return { cancelOrder, requestCancellation, requestReturn, cancelReturn };
}

export interface ReturnRequest {
  id: string;
  status: string;
  reason: string;
  refundAmount: string | number;
  refundMode: string;
  createdAt: string;
  orderItem?: { productVariant?: { name: string | null; product?: { name: string; slug: string } } };
}

export interface CancellationRequest {
  id: string;
  status: string;
  reason: string | null;
  refundAmount: string | number;
  createdAt: string;
  adminRemarks: string | null;
  orderItem?: { productVariant?: { name: string | null; product?: { name: string; slug: string } } };
}

export function useMyReturns() {
  const { isLoggedIn, user } = useAuth();
  return useQuery({
    queryKey: ['returns', user?.id],
    queryFn: async () => itemsOf(await api<ListReply<ReturnRequest, 'returns'>>('/returns/my', { query: { limit: 50 } }), 'returns'),
    enabled: isLoggedIn,
  });
}

export function useMyCancellations() {
  const { isLoggedIn, user } = useAuth();
  return useQuery({
    queryKey: ['cancellations', user?.id],
    queryFn: async () => itemsOf(await api<ListReply<CancellationRequest, 'cancellations'>>('/cancellations/my', { query: { limit: 50 } }), 'cancellations'),
    enabled: isLoggedIn,
  });
}

// ── Wishlist ────────────────────────────────────────────────────────────────

const WISHLIST_KEY = 'to_wishlist';
const readLocalWishlist = (): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(WISHLIST_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

interface ServerWishlistItem {
  wishlistItemId: string;
  variant: { id: string };
}

/**
 * Wishlist of variant ids. Signed out: kept in this browser. Signed in: the account's wishlist,
 * with anything saved while signed out merged in once (POST /wishlist/sync).
 */
export function useWishlist() {
  const { isLoggedIn, user } = useAuth();
  const qc = useQueryClient();
  const [local, setLocal] = useState<string[]>(readLocalWishlist);
  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(local));
    } catch {
      /* not persisted */
    }
  }, [local]);

  const key = ['wishlist', user?.id];
  const server = useQuery({
    queryKey: key,
    queryFn: () => api<Page<ServerWishlistItem>>('/wishlist', { query: { limit: 100 } }),
    enabled: isLoggedIn,
  });

  const synced = useRef<string | null>(null);
  useEffect(() => {
    if (!user || synced.current === user.id) return;
    synced.current = user.id;
    const pending = readLocalWishlist();
    if (pending.length === 0) return;
    api('/wishlist/sync', { method: 'POST', body: { variantIds: pending } })
      .then(() => {
        setLocal([]);
        void qc.invalidateQueries({ queryKey: ['wishlist'] });
      })
      .catch(() => undefined);
  }, [user, qc]);

  const ids = useMemo(
    () => new Set(isLoggedIn ? (server.data?.items ?? []).map((i) => i.variant.id) : local),
    [isLoggedIn, server.data, local],
  );

  const toggle = useCallback(
    async (variantId: string) => {
      if (!isLoggedIn) {
        setLocal((prev) => (prev.includes(variantId) ? prev.filter((v) => v !== variantId) : [...prev, variantId]));
        return;
      }
      if (ids.has(variantId)) await api(`/wishlist/${variantId}`, { method: 'DELETE' });
      else await api('/wishlist', { method: 'POST', body: { variantId } });
      await qc.invalidateQueries({ queryKey: ['wishlist'] });
    },
    [isLoggedIn, ids, qc],
  );

  return { ids, has: (variantId: string) => ids.has(variantId), toggle, isLoading: isLoggedIn && server.isPending };
}
