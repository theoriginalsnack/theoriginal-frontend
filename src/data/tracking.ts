import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { OrderStatus, ShipmentStatus } from './account';

export interface TrackingSpot { name: string; lat: number; lng: number }

export interface TrackedShipment {
  id: string;
  status: ShipmentStatus;
  courier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  expectedDeliveryAt: string | null;
  destination: { name: string; state: string; lat: number | null; lng: number | null };
  items: { name: string; size: string | null; quantity: number }[];
  events: { status: ShipmentStatus; location: string | null; at: string; lat: number | null; lng: number | null }[];
}

export interface OrderTracking { orderId: string; status: OrderStatus; createdAt: string; origin: TrackingSpot; shipments: TrackedShipment[] }

/** Refreshes by itself while the page is open, so a new stop shows up without reloading. */
export function useOrderTracking(orderId: string) {
  const { isLoggedIn, user } = useAuth();
  return useQuery({
    queryKey: ['tracking', user?.id, orderId],
    queryFn: () => api<OrderTracking>(`/orders/${encodeURIComponent(orderId)}/tracking`),
    enabled: isLoggedIn,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}
