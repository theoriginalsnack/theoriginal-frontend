import PasswordInput from '../PasswordInput';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'react-qr-code';
import { authClient, siteUrl } from '../../lib/auth-client';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../lib/format';

type ErrLike = { message?: string; code?: string; status?: number } | null | undefined;
const msg = (err: ErrLike, fallback: string) => {
  if (err?.code === 'INVALID_PASSWORD') return 'That password is incorrect.';
  if (err?.code === 'PASSWORD_COMPROMISED') return 'This password has appeared in a data breach. Please choose a different one.';
  if (err?.code === 'SESSION_EXPIRED' || err?.status === 403) return 'For your security, please sign out and sign in again, then retry.';
  return err?.message || fallback;
};

/** Password, two-factor authentication and signed-in devices. */
export default function SecurityTab() {
  return (
    <div className="security-stack">
      <PasswordSection />
      <TwoFactorSection />
      <SessionsSection />
    </div>
  );
}

function PasswordSection() {
  const { hasPassword, user } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!hasPassword) {
    const sendSetLink = async () => {
      setBusy(true);
      const { error } = await authClient.requestPasswordReset({ email: user!.email, redirectTo: siteUrl('/reset-password') });
      setBusy(false);
      setStatus(error ? { ok: false, text: msg(error, 'Could not send the email.') } : { ok: true, text: `We sent a link to ${user!.email} to set a password.` });
    };
    return (
      <section className="profile-section">
        <div className="profile-section-header"><h2>Password</h2></div>
        <p className="profile-empty-text">You sign in with Google. Add a password if you also want to sign in with your email.</p>
        {status && <p className={status.ok ? 'form-success' : 'form-error'} role="status">{status.text}</p>}
        <button type="button" className="profile-edit-btn" onClick={sendSetLink} disabled={busy}>Email me a link to set a password</button>
      </section>
    );
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    if (next.length < 10) return setStatus({ ok: false, text: 'Use at least 10 characters for the new password.' });
    setBusy(true);
    const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
    setBusy(false);
    if (error) return setStatus({ ok: false, text: msg(error, 'Could not change your password.') });
    setCurrent('');
    setNext('');
    setStatus({ ok: true, text: 'Password changed. Other devices have been signed out.' });
  };

  return (
    <section className="profile-section">
      <div className="profile-section-header"><h2>Change password</h2></div>
      <form className="security-form" onSubmit={handleSubmit} noValidate>
        <label className="form-field">
          <span>Current password</span>
          <PasswordInput value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" maxLength={128} />
        </label>
        <label className="form-field">
          <span>New password (10+ characters)</span>
          <PasswordInput value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" maxLength={128} />
        </label>
        {status && <p className={status.ok ? 'form-success' : 'form-error'} role="status">{status.text}</p>}
        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={busy || !current || !next}>{busy ? 'Saving…' : 'Change password'}</button>
        </div>
      </form>
    </section>
  );
}

type Setup = { totpURI: string; backupCodes: string[] };

function BackupCodes({ codes }: { codes: string[] }) {
  const download = () => {
    const blob = new Blob([`The Original — two-factor backup codes\nEach code works once.\n\n${codes.join('\n')}\n`], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'theoriginal-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="backup-codes">
      <p><strong>Save these backup codes.</strong> Each works once if you lose your phone. They won't be shown again.</p>
      <ul className="backup-codes-grid">{codes.map((c) => <li key={c}><code>{c}</code></li>)}</ul>
      <button type="button" className="profile-edit-btn" onClick={download}>Download codes</button>
    </div>
  );
}

function TwoFactorSection() {
  const { twoFactorEnabled, hasPassword, isDelightAdmin, refresh } = useAuth();
  const [password, setPassword] = useState('');
  const [setup, setSetup] = useState<Setup | null>(null);
  const [code, setCode] = useState('');
  const [freshCodes, setFreshCodes] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pw = hasPassword ? { password } : {};

  const secret = setup ? new URL(setup.totpURI).searchParams.get('secret') : null;

  const start = async () => {
    setError('');
    setBusy(true);
    const { data, error: err } = await authClient.twoFactor.enable(pw as { password: string });
    setBusy(false);
    if (err || !data || !('totpURI' in data)) return setError(msg(err, 'Could not start two-factor setup.'));
    setSetup({ totpURI: data.totpURI, backupCodes: data.backupCodes });
    setPassword('');
  };

  const confirm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code from your app.');
    setBusy(true);
    const { error: err } = await authClient.twoFactor.verifyTotp({ code });
    setBusy(false);
    if (err) return setError('That code didn’t match. Check the time on your phone and try a fresh code.');
    setFreshCodes(setup!.backupCodes);
    setSetup(null);
    setCode('');
    await refresh();
  };

  const disable = async () => {
    if (isDelightAdmin) return setError('Two-factor authentication is required for admin accounts.');
    if (!window.confirm('Turn off two-factor authentication? Your account will be protected by your password only.')) return;
    setError('');
    setBusy(true);
    const { error: err } = await authClient.twoFactor.disable(pw as { password: string });
    setBusy(false);
    if (err) return setError(msg(err, 'Could not turn off two-factor authentication.'));
    setPassword('');
    await refresh();
  };

  const regenerate = async () => {
    setError('');
    setBusy(true);
    const { data, error: err } = await authClient.twoFactor.generateBackupCodes(pw as { password: string });
    setBusy(false);
    if (err || !data) return setError(msg(err, 'Could not create new backup codes.'));
    setFreshCodes(data.backupCodes);
    setPassword('');
  };

  const passwordField = hasPassword && (
    <label className="form-field">
      <span>Confirm with your password</span>
      <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" maxLength={128} />
    </label>
  );

  return (
    <section className="profile-section">
      <div className="profile-section-header">
        <h2>Two-factor authentication</h2>
        <span className={`status-pill ${twoFactorEnabled ? 'is-on' : ''}`}>{twoFactorEnabled ? 'On' : 'Off'}</span>
      </div>
      <p className="profile-empty-text">
        After your password, you'll enter a code from an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password…).
        {isDelightAdmin && ' Required for admin accounts.'}
      </p>

      {freshCodes && <BackupCodes codes={freshCodes} />}

      {setup ? (
        <form className="twofa-setup" onSubmit={confirm} noValidate>
          <ol className="twofa-steps">
            <li>Scan this QR code with your authenticator app.</li>
            <li>Enter the 6-digit code it shows.</li>
          </ol>
          <div className="twofa-qr"><QRCode value={setup.totpURI} size={176} /></div>
          {secret && <p className="twofa-secret">Can't scan? Enter this key: <code>{secret}</code></p>}
          <label className="form-field">
            <span>6-digit code</span>
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={() => setSetup(null)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Checking…' : 'Turn on'}</button>
          </div>
        </form>
      ) : (
        <div className="security-form">
          {passwordField}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            {twoFactorEnabled ? (
              <>
                <button type="button" className="btn-secondary" onClick={regenerate} disabled={busy || (hasPassword && !password)}>New backup codes</button>
                {!isDelightAdmin && <button type="button" className="profile-remove-btn" onClick={disable} disabled={busy || (hasPassword && !password)}>Turn off</button>}
              </>
            ) : (
              <button type="button" className="btn-primary" onClick={start} disabled={busy || (hasPassword && !password)}>Set up two-factor</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function SessionsSection() {
  const qc = useQueryClient();
  const sessions = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      const { data, error } = await authClient.listSessions();
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  const current = authClient.useSession().data?.session.token;
  const [busy, setBusy] = useState(false);

  const revokeOthers = async () => {
    setBusy(true);
    await authClient.revokeOtherSessions();
    setBusy(false);
    await qc.invalidateQueries({ queryKey: ['sessions'] });
  };

  const others = (sessions.data ?? []).filter((s) => s.token !== current);
  const device = (ua?: string | null) => {
    if (!ua) return 'Unknown device';
    const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
    const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : 'Browser';
    return [browser, os].filter(Boolean).join(' on ');
  };

  return (
    <section className="profile-section">
      <div className="profile-section-header">
        <h2>Where you're signed in</h2>
        {others.length > 0 && <button type="button" className="profile-remove-btn" onClick={revokeOthers} disabled={busy}>Sign out other devices</button>}
      </div>
      {sessions.isPending ? (
        <p className="profile-empty-text">Loading…</p>
      ) : (
        <ul className="session-list">
          {(sessions.data ?? []).map((s) => (
            <li key={s.id} className="session-item">
              <strong>{device(s.userAgent)}</strong>
              {s.token === current && <span className="status-pill is-on">This device</span>}
              <span className="session-meta">Signed in {formatDateTime(s.createdAt)}{s.ipAddress ? ` · ${s.ipAddress}` : ''}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
