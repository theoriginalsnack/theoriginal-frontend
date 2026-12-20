import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { usePageMeta } from '../usePageMeta';
import './admin.css';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Orders = lazy(() => import('./pages/Orders'));
const Returns = lazy(() => import('./pages/Returns'));
const Cancellations = lazy(() => import('./pages/Cancellations'));
const Products = lazy(() => import('./pages/Products'));
const ProductEditor = lazy(() => import('./pages/ProductEditor'));
const Manufacturers = lazy(() => import('./pages/Manufacturers'));
const Inventory = lazy(() => import('./pages/Inventory'));
const Coupons = lazy(() => import('./pages/Coupons'));
const Coins = lazy(() => import('./pages/Coins'));
const Reviews = lazy(() => import('./pages/Reviews'));
const Customers = lazy(() => import('./pages/Customers'));
const Team = lazy(() => import('./pages/Team'));
const Permissions = lazy(() => import('./pages/Permissions'));
const CatalogSetup = lazy(() => import('./pages/CatalogSetup'));
const Marketplace = lazy(() => import('./pages/Marketplace'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Settings = lazy(() => import('./pages/Settings'));

interface MyPermissions {
  roles: string[];
  permissions: string[];
}

/** Sidebar entries. `module` = backend permission module needed to see it; `delightOnly` = system owner only. */
const NAV: { to: string; label: string; module?: string; delightOnly?: boolean; group: string }[] = [
  { to: '', label: 'Dashboard', group: 'Overview', module: 'ANALYTICS' },
  { to: 'analytics', label: 'Analytics', group: 'Overview', module: 'ANALYTICS' },
  { to: 'orders', label: 'Orders', group: 'Sales', module: 'ORDERS' },
  { to: 'returns', label: 'Returns', group: 'Sales', module: 'ORDERS' },
  { to: 'cancellations', label: 'Cancellations', group: 'Sales', module: 'ORDERS' },
  { to: 'coupons', label: 'Coupons', group: 'Sales', module: 'COUPONS' },
  { to: 'coins', label: 'TO Coins', group: 'Sales', module: 'COUPONS' },
  { to: 'products', label: 'Products', group: 'Catalog', module: 'PRODUCTS' },
  { to: 'inventory', label: 'Inventory', group: 'Catalog', module: 'PRODUCTS' },
  { to: 'reviews', label: 'Reviews', group: 'Catalog', module: 'REVIEWS' },
  { to: 'catalog-setup', label: 'Brands & categories', group: 'Catalog', module: 'MASTER_DATA' },
  { to: 'manufacturers', label: 'Manufacturers', group: 'Catalog', module: 'PRODUCTS' },
  { to: 'customers', label: 'Customers', group: 'People', module: 'USERS' },
  { to: 'marketplace', label: 'Sellers & influencers', group: 'People', module: 'SELLERS' },
  { to: 'team', label: 'Admin team', group: 'People', delightOnly: true },
  { to: 'permissions', label: 'Roles & permissions', group: 'People', delightOnly: true },
  { to: 'notifications', label: 'Notifications', group: 'System' },
  { to: 'settings', label: 'Store settings', group: 'System', delightOnly: true },
];

export default function AdminApp() {
  usePageMeta('Admin');
  const { user, isLoading, isLoggedIn, canAccessAdmin, isDelightAdmin, twoFactorEnabled, storeName, openLoginModal, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const perms = useQuery({
    queryKey: ['admin', 'permissions-me', user?.id],
    queryFn: () => api<MyPermissions>('/permissions/me'),
    enabled: canAccessAdmin,
  });
  const unread = useQuery({
    queryKey: ['admin', 'notifications-unread', user?.id],
    queryFn: () => api<{ count: number }>('/notifications/unread-count'),
    enabled: canAccessAdmin && twoFactorEnabled,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (!isLoading && !isLoggedIn) openLoginModal('sign-in');
  }, [isLoading, isLoggedIn, openLoginModal]);

  if (isLoading) return <div className="adm-gate"><span className="page-loader-spinner" aria-hidden="true" /></div>;

  if (!isLoggedIn) {
    return (
      <Gate title="Admin sign-in" body="Sign in with your admin account to continue.">
        <button type="button" className="adm-btn adm-btn-primary" onClick={() => openLoginModal('sign-in')}>Sign in</button>
      </Gate>
    );
  }
  if (!canAccessAdmin) {
    return (
      <Gate title="No admin access" body="Your account doesn't have access to the admin panel. Ask the store owner to add you.">
        <Link to="/" className="adm-btn">Back to the store</Link>
      </Gate>
    );
  }
  if (!twoFactorEnabled) {
    return (
      <Gate
        title="Turn on two-factor authentication"
        body="Admin accounts must use an authenticator app. Set it up in your account, then come back here."
      >
        <Link to="/profile?tab=security" className="adm-btn adm-btn-primary">Set up two-factor</Link>
      </Gate>
    );
  }

  const granted = new Set((perms.data?.permissions ?? []).map((p) => p.split(':')[0]));
  const visible = NAV.filter((n) => (n.delightOnly ? isDelightAdmin : !n.module || isDelightAdmin || granted.has(n.module)));
  const groups = [...new Set(visible.map((n) => n.group))];

  return (
    <div className="adm-shell">
      <aside className={`adm-sidebar ${menuOpen ? 'is-open' : ''}`}>
        <Link to="/admin" className="adm-brand" onClick={() => setMenuOpen(false)}>
          <span className="adm-brand-mark">TO</span>
          <span>
            <strong>The Original</strong>
            <small>{isDelightAdmin ? 'Store owner' : storeName ?? 'Admin'}</small>
          </span>
        </Link>
        <nav aria-label="Admin">
          {groups.map((g) => (
            <div key={g} className="adm-nav-group">
              <span className="adm-nav-heading">{g}</span>
              {visible.filter((n) => n.group === g).map((n) => (
                <NavLink key={n.to} to={n.to ? `/admin/${n.to}` : '/admin'} end={n.to === ''} className="adm-nav-link" onClick={() => setMenuOpen(false)}>
                  {n.label}
                  {n.to === 'notifications' && (unread.data?.count ?? 0) > 0 && <span className="adm-nav-count" aria-label={`${unread.data!.count} unread`}>{unread.data!.count}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-sidebar-foot">
          <Link to="/" className="adm-nav-link">← View store</Link>
          <button type="button" className="adm-nav-link adm-signout" onClick={() => void logout()}>Sign out</button>
        </div>
      </aside>
      <div className="adm-main">
        <header className="adm-topbar">
          <button type="button" className="adm-icon-btn adm-menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu" aria-expanded={menuOpen}>☰</button>
          <span className="adm-muted">Signed in as {user?.email}</span>
        </header>
        <main className="adm-content">
          <Suspense fallback={<p className="adm-muted">Loading…</p>}>
            <Routes>
              <Route index element={<Dashboard />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="orders" element={<Orders />} />
              <Route path="returns" element={<Returns />} />
              <Route path="cancellations" element={<Cancellations />} />
              <Route path="coupons" element={<Coupons />} />
              <Route path="coins" element={<Coins />} />
              <Route path="products" element={<Products />} />
              <Route path="products/:productId" element={<ProductEditor />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="reviews" element={<Reviews />} />
              <Route path="catalog-setup" element={<CatalogSetup />} />
              <Route path="manufacturers" element={<Manufacturers />} />
              <Route path="customers" element={<Customers />} />
              <Route path="marketplace" element={<Marketplace />} />
              <Route path="team" element={isDelightAdmin ? <Team /> : <Navigate to="/admin" replace />} />
              <Route path="permissions" element={isDelightAdmin ? <Permissions /> : <Navigate to="/admin" replace />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="settings" element={isDelightAdmin ? <Settings /> : <Navigate to="/admin" replace />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function Gate({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="adm-gate">
      <div className="adm-gate-card">
        <span className="adm-brand-mark" aria-hidden="true">TO</span>
        <h1>{title}</h1>
        <p className="adm-muted">{body}</p>
        {children}
      </div>
    </div>
  );
}
