import { useEffect, type ComponentType } from 'react';
import { createBrowserRouter, isRouteErrorResponse, Navigate, Outlet, RouterProvider, ScrollRestoration, useRouteError } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/query';
import ScrollRevealProvider from './components/ScrollRevealProvider';
import { ShopProvider, useShop } from './context/ShopContext';
import { AuthProvider } from './context/AuthContext';
import GlobalCartDrawer from './components/GlobalCartDrawer';
import LoginModal from './components/LoginModal';
import Home from './pages/Home';
import NotFound from './pages/NotFound';

// Scroll positions: in-app navigation uses React Router's per-entry keys. Full page loads all share the
// key "default" (as do plain #anchor jumps), so we key those by path + hash, and only reload / back-forward should restore them; a fresh
// visit (typed URL, external link) always starts at the top.
const SCROLL_STORAGE_KEY = 'to-scroll-positions';
const scrollKey = (location: { key: string; pathname: string; hash: string }) =>
  location.key === 'default' ? location.pathname + location.hash : location.key;

const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
if (navEntry?.type === 'navigate') {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SCROLL_STORAGE_KEY) ?? '{}') as Record<string, number>;
    delete saved[window.location.pathname];
    sessionStorage.setItem(SCROLL_STORAGE_KEY, JSON.stringify(saved));
  } catch {
    /* storage unavailable: nothing to forget */
  }
}

// After a deploy, an open tab still knows the old hashed chunk names, which no longer exist.
// Reload once to pick up the new build (the guard stops a reload loop if the server is really down).
const RELOAD_KEY = 'to-chunk-reload';
function reloadForNewBuild(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) < 10_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
window.addEventListener('vite:preloadError', (e) => {
  if (reloadForNewBuild()) e.preventDefault();
});

// Each page loads as its own chunk on first visit.
const page = (load: () => Promise<{ default: ComponentType }>) => async () => {
  try {
    return { Component: (await load()).default };
  } catch (err) {
    if (reloadForNewBuild()) return new Promise<never>(() => {}); // page is reloading
    throw err;
  }
};

/** Shown instead of React Router's developer screen when something unexpected breaks. */
function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="not-found-page">
      <div className="cart-empty-state not-found-state">
        <span className="not-found-tag">{notFound ? '404 • Page not found' : 'Something went wrong'}</span>
        <h1 className="cart-empty-title">{notFound ? 'Nothing found here' : 'This page didn’t load'}</h1>
        <p className="cart-empty-sub">
          {notFound ? 'The page you are looking for does not exist or has moved.' : 'Please reload. If it keeps happening, check your connection or try again in a minute.'}
        </p>
        <div className="hero-actions-row">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>Reload</button>
          <a href="/" className="btn-ghost">Back to the store</a>
        </div>
      </div>
    </main>
  );
}

// Smooth-scroll same-page "#id" links (Back to top, #reviews, ...). Global CSS smooth scrolling
// would also animate every route change, so it's done here instead.
function SmoothHashLinks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest('a[href^="#"]');
      const id = link?.getAttribute('href')?.slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      window.history.replaceState(window.history.state, '', `#${id}`);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}

function GlobalToast() {
  const { toastMessage } = useShop();
  return (
    <div aria-live="polite" role="status">
      {toastMessage && (
        <div className="shop-toast global-toast">
          <span className="global-toast-icon" aria-hidden="true">!</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

function RootLayout() {
  return (
    <AuthProvider>
      <ShopProvider>
        <ScrollRevealProvider>
          <SmoothHashLinks />
          <ScrollRestoration storageKey={SCROLL_STORAGE_KEY} getKey={scrollKey} />
          <Outlet />
          <GlobalCartDrawer />
          <LoginModal />
          <GlobalToast />
        </ScrollRevealProvider>
      </ShopProvider>
    </AuthProvider>
  );
}

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <></>, // blank for the few ms a lazy page chunk loads on first visit
    children: [
      { path: '/', element: <Home /> },
      { path: '/about', lazy: page(() => import('./pages/About')) },
      { path: '/cart', lazy: page(() => import('./pages/Cart')) },
      { path: '/checkout', lazy: page(() => import('./pages/Checkout')) },
      { path: '/contact', lazy: page(() => import('./pages/Contact')) },
      { path: '/gifting', element: <Navigate to="/bulk-orders" replace /> },
      { path: '/bulk-orders', lazy: page(() => import('./pages/BulkOrders')) },
      { path: '/cashew-school', lazy: page(() => import('./pages/CashewSchool')) },
      { path: '/pack-calculator', lazy: page(() => import('./pages/PackCalculator')) },
      { path: '/to-box', lazy: page(() => import('./pages/ToBox')) },
      { path: '/to-coins', lazy: page(() => import('./pages/ToCoins')) },
      { path: '/delivery', lazy: page(() => import('./pages/Delivery')) },
      { path: '/faq', lazy: page(() => import('./pages/Faq')) },
      { path: '/privacy-policy', lazy: page(() => import('./pages/PrivacyPolicy')) },
      { path: '/products', lazy: page(() => import('./pages/Products')) },
      { path: '/products/:id', lazy: page(() => import('./pages/ProductDetail')) },
      { path: '/profile', lazy: page(() => import('./pages/Profile')) },
      { path: '/refund-policy', lazy: page(() => import('./pages/RefundPolicy')) },
      { path: '/shipping-policy', lazy: page(() => import('./pages/ShippingPolicy')) },
      { path: '/terms-conditions', lazy: page(() => import('./pages/TermsConditions')) },
      { path: '/wishlist', lazy: page(() => import('./pages/Wishlist')) },
      { path: '/two-factor', lazy: page(() => import('./pages/TwoFactor')) },
      { path: '/reset-password', lazy: page(() => import('./pages/ResetPassword')) },
      { path: '/payment/status', lazy: page(() => import('./pages/PaymentStatus')) },
      { path: '/admin/*', lazy: page(() => import('./admin/AdminApp')) },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
