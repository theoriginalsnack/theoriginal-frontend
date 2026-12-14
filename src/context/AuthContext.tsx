import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authClient } from '../lib/auth-client';
import { api } from '../lib/api';

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  phoneNumber?: string | null;
  twoFactorEnabled?: boolean | null;
}

/** GET /api/startup for a signed-in user. */
interface StartupInfo {
  isDelightAdmin: boolean;
  isSiteAdmin: boolean;
  isSeller: boolean;
  storeName: string | null;
  cartItemCount: number;
  wishlistItemCount: number;
  twoFactorEnabled?: boolean;
  hasPassword?: boolean;
}

export type LoginMode = 'sign-in' | 'sign-up' | 'forgot';

interface AuthContextValue {
  user: User | null;
  isLoggedIn: boolean;
  /** True until the first session check finishes (avoid redirecting before we know). */
  isLoading: boolean;
  isDelightAdmin: boolean;
  isSiteAdmin: boolean;
  isSeller: boolean;
  /** Can open the admin panel (Delight admin, site admin, or seller). */
  canAccessAdmin: boolean;
  storeName: string | null;
  hasPassword: boolean;
  twoFactorEnabled: boolean;
  logout: () => Promise<void>;
  /** Re-reads the session and role info (after sign-in, 2FA changes, profile edits). */
  refresh: () => Promise<void>;
  isLoginModalOpen: boolean;
  loginMode: LoginMode;
  openLoginModal: (mode?: LoginMode) => void;
  closeLoginModal: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STARTUP_QUERY_KEY = ['startup'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = authClient.useSession();
  const user = (session.data?.user as User | undefined) ?? null;

  const startup = useQuery({
    queryKey: [...STARTUP_QUERY_KEY, user?.id],
    queryFn: () => api<StartupInfo>('/startup'),
    enabled: Boolean(user),
  });

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginMode, setLoginMode] = useState<LoginMode>('sign-in');

  const openLoginModal = useCallback((mode: LoginMode = 'sign-in') => {
    setLoginMode(mode);
    setIsLoginModalOpen(true);
  }, []);
  const closeLoginModal = useCallback(() => setIsLoginModalOpen(false), []);

  const refresh = useCallback(async () => {
    await session.refetch();
    await queryClient.invalidateQueries({ queryKey: STARTUP_QUERY_KEY });
  }, [session, queryClient]);

  const logout = useCallback(async () => {
    await authClient.signOut();
    // Everything cached belonged to the signed-in user.
    queryClient.clear();
    await session.refetch();
  }, [queryClient, session]);

  const info = startup.data;
  const value = useMemo<AuthContextValue>(() => {
    const isDelightAdmin = Boolean(info?.isDelightAdmin);
    const isSiteAdmin = Boolean(info?.isSiteAdmin);
    const isSeller = Boolean(info?.isSeller);
    return {
      user,
      isLoggedIn: Boolean(user),
      isLoading: session.isPending || (Boolean(user) && startup.isPending),
      isDelightAdmin,
      isSiteAdmin,
      isSeller,
      canAccessAdmin: isDelightAdmin || isSiteAdmin || isSeller,
      storeName: info?.storeName ?? null,
      hasPassword: info?.hasPassword ?? true,
      twoFactorEnabled: Boolean(info?.twoFactorEnabled ?? user?.twoFactorEnabled),
      logout,
      refresh,
      isLoginModalOpen,
      loginMode,
      openLoginModal,
      closeLoginModal,
    };
  }, [user, info, session.isPending, startup.isPending, logout, refresh, isLoginModalOpen, loginMode, openLoginModal, closeLoginModal]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
