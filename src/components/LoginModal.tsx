import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth, type LoginMode } from '../context/AuthContext';
import { authClient, captchaHeaders, siteUrl } from '../lib/auth-client';
import GoogleButton from './GoogleButton';

function GiftBoxBenefitIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Box base */}
      <rect x="3.5" y="9.5" width="17" height="11.5" rx="2" fill="url(#giftBoxBody)" stroke="#FDE68A" strokeWidth="1.1"/>
      {/* Box lid */}
      <rect x="2.5" y="6" width="19" height="4" rx="1.5" fill="url(#giftBoxLid)" stroke="#FFFBEB" strokeWidth="1.1"/>
      {/* Vertical Ribbon */}
      <rect x="10.5" y="6" width="3" height="15" fill="#E11D48"/>
      {/* Horizontal Ribbon on Lid */}
      <line x1="2.5" y1="8" x2="21.5" y2="8" stroke="#BE123C" strokeWidth="0.8" opacity="0.4"/>
      {/* Satin Bow Loops */}
      <path d="M12 6C10.2 3.8 6.8 3.2 5.8 4.8C4.7 6.4 8.2 6.4 12 6Z" fill="#F43F5E" stroke="#BE123C" strokeWidth="0.75"/>
      <path d="M12 6C13.8 3.8 17.2 3.2 18.2 4.8C19.3 6.4 15.8 6.4 12 6Z" fill="#F43F5E" stroke="#BE123C" strokeWidth="0.75"/>
      <circle cx="12" cy="6" r="1.5" fill="#FFEAA7"/>
      <defs>
        <linearGradient id="giftBoxBody" x1="3.5" y1="9.5" x2="20.5" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F59E0B"/>
          <stop offset="1" stopColor="#92400E"/>
        </linearGradient>
        <linearGradient id="giftBoxLid" x1="2.5" y1="6" x2="21.5" y2="10" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE68A"/>
          <stop offset="1" stopColor="#D97706"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

function ShippingBenefitIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Truck Body */}
      <path d="M1.5 5C1.5 4.17 2.17 3.5 3 3.5H13.5C14.33 3.5 15 4.17 15 5V14.5C15 15.33 14.33 16 13.5 16H3C2.17 16 1.5 15.33 1.5 14.5V5Z" fill="url(#truckBodyGrad)" stroke="#FDE68A" strokeWidth="1.1"/>
      {/* Truck Cab */}
      <path d="M15 8H18.6C19.1 8 19.55 8.28 19.78 8.72L22.18 12.32C22.38 12.68 22.5 13.08 22.5 13.5V15C22.5 15.55 22.05 16 21.5 16H15V8Z" fill="url(#truckCabGrad)" stroke="#FDE68A" strokeWidth="1.1"/>
      {/* Cab Window */}
      <path d="M16.5 9.5H18.4L20.2 12.5H16.5V9.5Z" fill="#14212C" opacity="0.6"/>
      {/* Wheels */}
      <circle cx="5.5" cy="17.5" r="2.5" fill="#14212C" stroke="#FFEAA7" strokeWidth="1.3"/>
      <circle cx="18" cy="17.5" r="2.5" fill="#14212C" stroke="#FFEAA7" strokeWidth="1.3"/>
      <circle cx="5.5" cy="17.5" r="1" fill="#FFEAA7"/>
      <circle cx="18" cy="17.5" r="1" fill="#FFEAA7"/>
      {/* Speed lines */}
      <line x1="3.5" y1="8" x2="8.5" y2="8" stroke="#FFEAA7" strokeWidth="1.1" strokeLinecap="round"/>
      <line x1="3.5" y1="11" x2="6.5" y2="11" stroke="#FFEAA7" strokeWidth="1.1" strokeLinecap="round"/>
      <defs>
        <linearGradient id="truckBodyGrad" x1="1.5" y1="3.5" x2="15" y2="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D97706"/>
          <stop offset="1" stopColor="#78350F"/>
        </linearGradient>
        <linearGradient id="truckCabGrad" x1="15" y1="8" x2="22.5" y2="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F59E0B"/>
          <stop offset="1" stopColor="#B45309"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

function EarlyAccessBenefitIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M13 1.5L3.5 13.5H11.5L9.5 22.5L20.5 10.5H13L15.5 1.5H13Z" fill="url(#flashGrad)" stroke="#FFFBEB" strokeWidth="1.1" strokeLinejoin="round"/>
      <defs>
        <linearGradient id="flashGrad" x1="3.5" y1="1.5" x2="20.5" y2="22.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047"/>
          <stop offset="0.45" stopColor="#F59E0B"/>
          <stop offset="1" stopColor="#B45309"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

const BENEFITS = [
  {
    icon: <GiftBoxBenefitIcon />,
    title: 'Track every order',
    desc: 'See dispatch and delivery status for every pack, and request returns or cancellations in a tap.',
  },
  {
    icon: <ShippingBenefitIcon />,
    title: 'Faster checkout',
    desc: 'Saved addresses and your bag follow you across devices.',
  },
  {
    icon: <EarlyAccessBenefitIcon />,
    title: 'Wishlist & member drops',
    desc: 'Save favourites and get first access to limited jumbo harvests and seasonal calibers.',
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Better Auth error → a sentence a shopper can act on. */
function authErrorMessage(error: { code?: string; message?: string; status?: number } | null | undefined, fallback: string) {
  switch (error?.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'That email and password don\u2019t match. Try again or reset your password.';
    case 'EMAIL_NOT_VERIFIED':
      return 'Please verify your email first. We\u2019ve sent you a fresh link.';
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'An account with this email already exists. Sign in instead.';
    case 'PASSWORD_COMPROMISED':
      return 'This password has appeared in a data breach. Please choose a different one.';
    case 'PASSWORD_TOO_SHORT':
      return 'Use at least 10 characters for your password.';
  }
  if (error?.status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
  return error?.message || fallback;
}

// Form state lives in an inner component that unmounts on close, so it resets for free.
export default function LoginModal() {
  const { isLoginModalOpen } = useAuth();
  return isLoginModalOpen ? <LoginModalContent /> : null;
}

function LoginModalContent() {
  const { closeLoginModal, loginMode, refresh } = useAuth();
  const [mode, setMode] = useState<LoginMode>(loginMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeBenefit, setActiveBenefit] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => setActiveBenefit((prev) => (prev + 1) % BENEFITS.length), 2800);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLoginModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeLoginModal]);

  const switchMode = (next: LoginMode) => {
    setMode(next);
    setError('');
    setNotice(null);
  };

  const here = window.location.pathname + window.location.search;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const mail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(mail)) return setError('Please enter a valid email address.');
    if (mode !== 'forgot' && password.length < (mode === 'sign-up' ? 10 : 1)) {
      return setError(mode === 'sign-up' ? 'Use at least 10 characters for your password.' : 'Please enter your password.');
    }
    if (mode === 'sign-up' && name.trim().length < 2) return setError('Please tell us your name.');

    setLoading(true);
    try {
      if (mode === 'sign-in') {
        const { error: err } = await authClient.signIn.email({
          email: mail,
          password,
          callbackURL: siteUrl(here),
          fetchOptions: { headers: await captchaHeaders('sign_in') },
        });
        // 2FA accounts are redirected to /two-factor by the client plugin before we get here.
        if (err) return setError(authErrorMessage(err, 'Sign in failed. Please try again.'));
        await refresh();
        closeLoginModal();
      } else if (mode === 'sign-up') {
        const { error: err } = await authClient.signUp.email({
          name: name.trim(),
          email: mail,
          password,
          callbackURL: siteUrl('/profile?verified=1'),
          fetchOptions: { headers: await captchaHeaders('sign_up') },
        });
        if (err) return setError(authErrorMessage(err, 'Sign up failed. Please try again.'));
        setNotice({
          title: 'Check your inbox',
          body: `We sent a verification link to ${mail}. Open it to activate your account; you\u2019ll be signed in automatically.`,
        });
      } else {
        const { error: err } = await authClient.requestPasswordReset({
          email: mail,
          redirectTo: siteUrl('/reset-password'),
          fetchOptions: { headers: await captchaHeaders('password_reset') },
        });
        if (err && err.status === 429) return setError(authErrorMessage(err, ''));
        // Same message whether or not the account exists, so emails can't be probed.
        setNotice({
          title: 'Check your inbox',
          body: `If an account exists for ${mail}, we\u2019ve sent a link to reset your password. It expires in an hour.`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const heading = { 'sign-in': 'Welcome back', 'sign-up': 'Create your account', forgot: 'Reset your password' }[mode];
  const subheading = {
    'sign-in': 'Sign in to track orders, save addresses and check out faster.',
    'sign-up': 'Join The Original family. It takes less than a minute.',
    forgot: 'Enter your account email and we\u2019ll send you a reset link.',
  }[mode];

  return (
    <div className="login-modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) closeLoginModal(); }}>
      <div className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-heading">
        {/* ── LEFT PANEL: Brand + Benefits ── */}
        <div className="login-modal-left">
          <div className="login-modal-left-bg" />
          <div className="login-modal-left-content">
            <div className="login-brand">
              <div className="login-brand-mark">TO</div>
              <div className="login-brand-info">
                <span className="login-brand-name">The Original</span>
                <span className="login-brand-tagline">From the Cashew Capital, Palasa</span>
              </div>
            </div>
            <div className="login-hero-text">
              <h2>Welcome to<br />The Original</h2>
              <p>India&apos;s finest cashews, direct from our factory in Palasa.</p>
            </div>
            <div className="login-benefits-ticker">
              {BENEFITS.map((b, i) => (
                <div key={b.title} className={`login-benefit-card ${i === activeBenefit ? 'active' : ''}`}>
                  <span className="login-benefit-icon">{b.icon}</span>
                  <div>
                    <div className="login-benefit-title">{b.title}</div>
                    <div className="login-benefit-desc">{b.desc}</div>
                  </div>
                </div>
              ))}
              <div className="login-benefit-dots">
                {BENEFITS.map((b, i) => (
                  <button
                    key={b.title}
                    type="button"
                    className={`login-benefit-dot ${i === activeBenefit ? 'active' : ''}`}
                    onClick={() => { setActiveBenefit(i); if (intervalRef.current) clearInterval(intervalRef.current); }}
                    aria-label={`Benefit ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL: Form ── */}
        <div className="login-modal-right">
          <button type="button" className="login-modal-close" onClick={closeLoginModal} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          {notice ? (
            <div className="login-success" role="status">
              <div className="login-success-icon">✉</div>
              <h3>{notice.title}</h3>
              <p>{notice.body}</p>
              <button type="button" className="login-back-btn" onClick={() => switchMode('sign-in')}>
                ← Back to sign in
              </button>
            </div>
          ) : (
            <>
              <div className="login-form-header">
                <h2 id="login-heading">{heading}</h2>
                <p>{subheading}</p>
              </div>

              {mode !== 'forgot' && (
                <div className="login-tab-switcher" role="tablist">
                  <button type="button" role="tab" aria-selected={mode === 'sign-in'} className={`login-switcher-btn ${mode === 'sign-in' ? 'active' : ''}`} onClick={() => switchMode('sign-in')}>
                    Sign in
                  </button>
                  <button type="button" role="tab" aria-selected={mode === 'sign-up'} className={`login-switcher-btn ${mode === 'sign-up' ? 'active' : ''}`} onClick={() => switchMode('sign-up')}>
                    Create account
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="login-form" noValidate>
                {mode === 'sign-up' && (
                  <>
                    <label className="login-label" htmlFor="login-name">Full name</label>
                    <div className="login-input-wrap">
                      <input id="login-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="login-text-input" autoComplete="name" placeholder="Your name" maxLength={80} />
                    </div>
                  </>
                )}

                <label className="login-label" htmlFor="login-email">Email address</label>
                <div className="login-input-wrap">
                  <span className="login-input-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="20" height="16" x="2" y="4" rx="2.5" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </span>
                  <input id="login-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="login-text-input" autoFocus autoComplete="email" inputMode="email" />
                </div>

                {mode !== 'forgot' && (
                  <>
                    <label className="login-label" htmlFor="login-password">Password</label>
                    <div className="login-input-wrap">
                      <input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="login-text-input"
                        autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                        placeholder={mode === 'sign-up' ? 'At least 10 characters' : 'Your password'}
                        maxLength={128}
                      />
                    </div>
                  </>
                )}

                {error && <p className="login-error" role="alert">{error}</p>}

                <button type="submit" className="login-submit-btn" disabled={loading}>
                  {loading
                    ? 'Please wait…'
                    : { 'sign-in': 'Sign in', 'sign-up': 'Create account', forgot: 'Send reset link' }[mode]}
                </button>

                {mode === 'sign-in' && (
                  <button type="button" className="login-back-btn" onClick={() => switchMode('forgot')}>
                    Forgot your password?
                  </button>
                )}
                {mode === 'forgot' && (
                  <button type="button" className="login-back-btn" onClick={() => switchMode('sign-in')}>
                    ← Back to sign in
                  </button>
                )}

                {mode !== 'forgot' && (
                  <>
                    <div className="login-divider"><span>or</span></div>
                    <GoogleButton callbackPath={here} onError={setError} />
                  </>
                )}

                <p className="login-terms">
                  By continuing, you agree to our <Link to="/terms-conditions">Terms</Link> &amp;{' '}
                  <Link to="/privacy-policy">Privacy Policy</Link>
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
