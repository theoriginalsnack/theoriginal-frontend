import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import AuthCard from '../components/AuthCard';
import PasswordInput from '../components/PasswordInput';
import { authClient } from '../lib/auth-client';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../usePageMeta';

/** Landing page for the emailed password-reset link (?token=…). */
export default function ResetPasswordPage() {
  usePageMeta('Reset your password');
  const [params] = useSearchParams();
  const { openLoginModal } = useAuth();
  const token = params.get('token');
  const linkError = params.get('error');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!token || linkError) {
    return (
      <AuthCard title="This link has expired" subtitle="Password-reset links work once and expire after an hour. Request a new one below.">
        <button type="button" className="btn-primary auth-submit" onClick={() => openLoginModal('forgot')}>
          Send a new link
        </button>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title="Password updated" subtitle="You've been signed out everywhere. Sign in with your new password.">
        <button type="button" className="btn-primary auth-submit" onClick={() => openLoginModal('sign-in')}>
          Sign in
        </button>
      </AuthCard>
    );
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (password.length < 10) return setError('Use at least 10 characters.');
    if (password !== confirm) return setError('The two passwords don’t match.');
    setBusy(true);
    const { error: err } = await authClient.resetPassword({ newPassword: password, token });
    setBusy(false);
    if (err) {
      if (err.code === 'PASSWORD_COMPROMISED') return setError('This password has appeared in a data breach. Please choose a different one.');
      return setError(err.code === 'INVALID_TOKEN' ? 'This link has expired. Request a new one.' : err.message || 'Could not reset your password.');
    }
    setDone(true);
  };

  return (
    <AuthCard title="Choose a new password" subtitle="At least 10 characters. Avoid passwords you use elsewhere.">
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="auth-label" htmlFor="rp-new">New password</label>
        <PasswordInput id="rp-new" className="auth-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" maxLength={128} autoFocus />
        <label className="auth-label" htmlFor="rp-confirm">Confirm new password</label>
        <PasswordInput id="rp-confirm" className="auth-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" maxLength={128} />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="submit" className="btn-primary auth-submit" disabled={busy}>
          {busy ? 'Saving…' : 'Update password'}
        </button>
      </form>
    </AuthCard>
  );
}
