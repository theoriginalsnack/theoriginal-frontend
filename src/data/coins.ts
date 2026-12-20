import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CoinRules } from '../lib/coins';

/** TO Coins data. If the server has no coins (or they're switched off in Admin), everything coin-related stays hidden. */

const OFF: CoinRules = { enabled: false, earnPercent: 5, redeemCapPercent: 10, expiryDays: 90, welcomeCoins: 10, gstPercent: 5, pricesIncludeGst: true };

export const COIN_RULES_KEY = ['coin-rules'] as const;

export function useCoinRules(): CoinRules {
  const q = useQuery({ queryKey: COIN_RULES_KEY, queryFn: () => api<CoinRules>('/coins/settings'), staleTime: 5 * 60_000, retry: false });
  return q.data ?? OFF;
}

export interface CoinQuote { enabled: boolean; balance: number; max: number; earn: number; held: number; expiryDays: number }

/** What can be used and earned on the signed-in customer's current bag. `bagKey` changes whenever the bag's value does. */
export function useCoinQuote(bagKey: string) {
  const { isLoggedIn, user } = useAuth();
  const rules = useCoinRules();
  return useQuery({ queryKey: ['coins', 'quote', user?.id, bagKey], queryFn: () => api<CoinQuote>('/coins/quote'), enabled: isLoggedIn && rules.enabled, retry: false });
}

export type CoinEntryType = 'WELCOME' | 'EARNED' | 'REDEEMED' | 'RETURNED' | 'REVERSED' | 'EXPIRED' | 'ADJUSTED';

export interface MyCoins {
  enabled: boolean;
  expiryDays: number;
  balance: number;
  held: number;
  onTheWay: number;
  lots: { remaining: number; expiresAt: string }[];
  entries: { id: number; type: CoinEntryType; amount: number; balanceAfter: number; orderId: string | null; note: string | null; createdAt: string; expiresAt: string | null }[];
}

export function useMyCoins() {
  const { isLoggedIn, user } = useAuth();
  return useQuery({ queryKey: ['coins', 'me', user?.id], queryFn: () => api<MyCoins>('/coins/me'), enabled: isLoggedIn, staleTime: 0 });
}

export interface ProfileStep { key: 'name' | 'email' | 'mobile' | 'address'; done: boolean }
export interface ProfileProgress { enabled: boolean; coins: number; steps: ProfileStep[]; percent: number; addedAt: string | null; numberUsed: boolean }

/** How complete the profile is. The server adds the coins itself the moment it reaches 100%. */
export function useProfileProgress() {
  const { isLoggedIn, user } = useAuth();
  return useQuery({ queryKey: ['coins', 'profile', user?.id], queryFn: () => api<ProfileProgress>('/coins/profile'), enabled: isLoggedIn, staleTime: 0, retry: false });
}

export interface OrderCoins { used: number; returned: number; toEarn: number; earned: number; reversed: number }

export const COIN_ENTRY_LABEL: Record<CoinEntryType, string> = {
  WELCOME: 'Profile completed',
  EARNED: 'Earned',
  REDEEMED: 'Used',
  RETURNED: 'Given back',
  REVERSED: 'Taken back (order cancelled or returned)',
  EXPIRED: 'Expired',
  ADJUSTED: 'Added or removed by our team',
};
