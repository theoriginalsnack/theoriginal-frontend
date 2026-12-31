import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import AuthCard from '../components/AuthCard';
import { authClient } from '../lib/auth-client';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../usePageMeta';

/** Second step of sign-in for accounts with two-factor authentication. */
export default function TwoFactorPage() {
  usePageMeta('Two-factor verification');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [useBackup, setUseBackup] = useState(false);
  const [code, setCode] = useState('');
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const next = params.get('next');
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/profile';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const value = code.trim();
    if (!useBackup && !/^\d{6}$/.test(value)) return setError('Enter the 6-digit code from your authenticator app.');
    if (useBackup && value.length < 6) return setError('Enter one of your backup codes.');
    setBusy(true);
    const { error: err } = useBackup
      ? await authClient.twoFactor.verifyBackupCode({ code: value, trustDevice })
      : await authClient.twoFactor.verifyTotp({ code: value, trustDevice });
    setBusy(false);
    if (err) {
      if (err.status === 401 && /expired|session/i.test(err.message ?? '')) {
        return setError('This sign-in attempt expired. Please sign in again.');
      }
      return setError(err.status === 429 ? 'Too many attempts. Please wait and try again.' : 'That code didn’t work. Try a fresh one.');
    }
    await refresh();
    navigate(target, { replace: true });
  };

  return (
    <AuthCard
      title="Two-factor verification"
      subtitle={useBackup ? 'Enter one of the backup codes you saved when you set up two-factor authentication.' : 'Open your authenticator app and enter the 6-digit code for The Original.'}
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="auth-label" htmlFor="tf-code">{useBackup ? 'Backup code' : 'Authentication code'}</label>
        <input
          id="tf-code"
          className="auth-input auth-code-input"
          value={code}
          onChange={(e) => setCode(useBackup ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode={useBackup ? 'text' : 'numeric'}
          autoComplete="one-time-code"
          autoFocus
          maxLength={useBackup ? 32 : 6}
          placeholder={useBackup ? 'XXXXX-XXXXX' : '123456'}
        />
        <label className="auth-check">
          <input type="checkbox" checked={trustDevice} onChange={(e) => setTrustDevice(e.target.checked)} />
          Trust this device for 30 days
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="submit" className="btn-primary auth-submit" disabled={busy}>
          {busy ? 'Verifying…' : 'Verify and continue'}
        </button>
        <button type="button" className="auth-link-btn" onClick={() => { setUseBackup((v) => !v); setCode(''); setError(''); }}>
          {useBackup ? 'Use your authenticator app instead' : 'Lost your phone? Use a backup code'}
        </button>
      </form>
    </AuthCard>
  );
}
