import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useCoinRules } from '../data/coins';
import Nav from './Nav';
import Footer from './Footer';
import ProfileMeter from './account/ProfileMeter';
import ProfileTab from './account/ProfileTab';
import OrdersTab from './account/OrdersTab';
import CoinsTab from './account/CoinsTab';
import ReturnsTab from './account/ReturnsTab';
import AddressesTab from './account/AddressesTab';
import SecurityTab from './account/SecurityTab';

const TABS = [
  { id: 'profile', label: 'My profile', Component: ProfileTab },
  { id: 'orders', label: 'Orders', Component: OrdersTab },
  { id: 'coins', label: 'My TO Coins', Component: CoinsTab },
  { id: 'returns', label: 'Returns & cancellations', Component: ReturnsTab },
  { id: 'addresses', label: 'Saved addresses', Component: AddressesTab },
  { id: 'security', label: 'Sign-in & security', Component: SecurityTab },
] as const;

export default function ProfilePageClient() {
  const { user, isLoggedIn, isLoading, canAccessAdmin, logout, openLoginModal } = useAuth();
  const coins = useCoinRules();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const active = TABS.find((t) => t.id === tabParam) ?? TABS[0];

  // Signed out (once we know): ask them to sign in rather than showing an empty account.
  useEffect(() => {
    if (!isLoading && !isLoggedIn) openLoginModal('sign-in');
  }, [isLoading, isLoggedIn, openLoginModal]);

  const banner = params.get('verified')
    ? 'Your email is verified. Welcome to The Original!'
    : params.get('email_changed')
      ? 'Your email address has been updated.'
      : null;

  return (
    <>
      <Nav />
      <main className="profile-page">
        {isLoading ? (
          <p className="profile-empty-text profile-loading">Loading your account…</p>
        ) : !user ? (
          <div className="profile-empty profile-signed-out">
            <h1>Your account</h1>
            <p className="profile-empty-text">Sign in to see your orders, addresses and account settings.</p>
            <button type="button" className="btn-primary" onClick={() => openLoginModal('sign-in')}>Sign in</button>
          </div>
        ) : (
          <>
            <header className="profile-hero">
              <div className="profile-hero-inner">
                <div className="profile-avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</div>
                <div className="profile-hero-info">
                  <h1 className="profile-hero-name">{user.name}</h1>
                  <span className="profile-hero-email">{user.email}</span>
                </div>
                {coins.enabled && <ProfileMeter onStep={(tab) => setParams({ tab, edit: '1' }, { replace: true })} />}
              </div>
            </header>
            {banner && <p className="form-success profile-banner" role="status">{banner}</p>}
            <div className="profile-layout">
              <nav className="profile-sidebar" aria-label="Account sections">
                {TABS.filter((t) => t.id !== 'coins' || coins.enabled).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`profile-tab-btn ${active.id === t.id ? 'active' : ''}`}
                    aria-current={active.id === t.id ? 'page' : undefined}
                    onClick={() => setParams({ tab: t.id }, { replace: true })}
                  >
                    {t.label}
                  </button>
                ))}
                {canAccessAdmin && <Link to="/admin" className="profile-tab-btn">Admin panel ↗</Link>}
                <button type="button" className="profile-signout-btn" onClick={() => void logout()}>Sign out</button>
              </nav>
              <div className="profile-content">
                <active.Component />
              </div>
            </div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
