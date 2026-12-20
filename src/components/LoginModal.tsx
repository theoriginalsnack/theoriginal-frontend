import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth, type LoginMode } from '../context/AuthContext';
import { authClient, captchaHeaders, siteUrl } from '../lib/auth-client';
import { useCoinRules } from '../data/coins';
import GoogleButton from './GoogleButton';
import PasswordInput from './PasswordInput';
import '../styles/login.css';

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

/** Why it's worth signing in. The coin lines follow Admin > TO Coins and disappear when coins are off. */
function Benefits() {
  const coins = useCoinRules();
  const items = [
    coins.enabled && coins.welcomeCoins > 0 && { title: `${coins.welcomeCoins} TO Coins free`, text: `When you complete your profile. Worth \u20b9${coins.welcomeCoins}.` },
    coins.enabled && coins.earnPercent > 0 && { title: `${coins.earnPercent}% back in coins`, text: 'On your orders, to spend on the next one.' },
    { title: 'Offers and coupons', text: 'Only for signed-in customers.' },
    { title: 'Easy order tracking', text: 'See where your order is on a map.' },
  ].filter((i) => i !== false);
  return (
    <ul className="lm-perks" aria-label="Why sign in">
      {items.map((i) => (
        <li key={i.title}><strong>{i.title}</strong><span>{i.text}</span></li>
      ))}
    </ul>
  );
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
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [loading, setLoading] = useState(false);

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
          // Unticked: the sign-in ends when the browser is closed.
          rememberMe: remember,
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

  const heading = { 'sign-in': 'Welcome back.', 'sign-up': 'Create your account.', forgot: 'Reset your password.' }[mode];
  const subheading = {
    'sign-in': 'Sign in to see your orders and check out faster.',
    'sign-up': 'Your orders and addresses, saved in one place.',
    forgot: 'Enter your email and we\u2019ll send you a reset link.',
  }[mode];

  return (
    <div className="lm-overlay" onClick={(e) => { if (e.target === e.currentTarget) closeLoginModal(); }}>
      <div className="lm" role="dialog" aria-modal="true" aria-labelledby="login-heading">
        <div className={mode === 'forgot' || notice ? 'lm-photo is-plain' : 'lm-photo'}>
          <img src="/about/pack-bowl.jpg" alt="The Original pouch beside a bowl of Palasa cashews" width={952} height={1269} />
          {mode !== 'forgot' && !notice && <Benefits />}
        </div>

        <div className="lm-side">
          <button type="button" className="lm-close" onClick={closeLoginModal}>Close</button>

          {notice ? (
            <div className="lm-notice" role="status">
              <h2 id="login-heading">{notice.title}</h2>
              <p>{notice.body}</p>
              <button type="button" className="cp-btn cp-btn-line" onClick={() => switchMode('sign-in')}>Back to sign in</button>
            </div>
          ) : (
            <>
              <h2 id="login-heading">{heading}</h2>
              <p className="lm-sub">{subheading}</p>

              <form onSubmit={handleSubmit} className="lm-form" noValidate>
                {mode === 'sign-up' && (
                  <div className="lm-field">
                    <label htmlFor="login-name">Full name</label>
                    <input id="login-name" type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
                  </div>
                )}

                <div className="lm-field">
                  <label htmlFor="login-email">Email</label>
                  <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus autoComplete="email" inputMode="email" />
                </div>

                {mode !== 'forgot' && (
                  <div className="lm-field">
                    <label htmlFor="login-password">Password</label>
                    <PasswordInput
                      id="login-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                      aria-describedby={mode === 'sign-up' ? 'login-password-hint' : undefined}
                      maxLength={128}
                    />
                    {mode === 'sign-up' && <small id="login-password-hint">At least 10 characters</small>}
                  </div>
                )}

                {mode === 'sign-in' && (
                  <div className="lm-row">
                    <label className="lm-remember">
                      <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                      Remember me
                    </label>
                    <button type="button" className="lm-forgot" onClick={() => switchMode('forgot')}>Forgot password?</button>
                  </div>
                )}

                {error && <p className="lm-error" role="alert">{error}</p>}

                <button type="submit" className="cp-btn cp-btn-primary lm-submit" disabled={loading}>
                  {loading ? 'Please wait…' : { 'sign-in': 'Sign in', 'sign-up': 'Create account', forgot: 'Send reset link' }[mode]}
                </button>

                {mode !== 'forgot' && <GoogleButton callbackPath={here} onError={setError} />}
              </form>

              <div className="lm-switch">
                <span>{{ 'sign-in': 'New here?', 'sign-up': 'Have an account?', forgot: 'Remembered it?' }[mode]}</span>
                <button type="button" className="cp-btn cp-btn-line" onClick={() => switchMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}>
                  {mode === 'sign-in' ? 'Create account' : 'Sign in'}
                </button>
              </div>

              <p className="lm-terms">
                By continuing, you agree to our <Link to="/terms-conditions">Terms</Link> and <Link to="/privacy-policy">Privacy Policy</Link>.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
