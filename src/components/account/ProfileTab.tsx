import { useState, type FormEvent } from 'react';
import { authClient, siteUrl } from '../../lib/auth-client';
import { useAuth } from '../../context/AuthContext';

/** Name, mobile number and email. Email changes are confirmed from the current inbox first. */
export default function ProfileTab() {
  const { user, refresh } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState((user?.phoneNumber ?? '').replace(/^\+91/, ''));
  const [newEmail, setNewEmail] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    if (name.trim().length < 2) return setStatus({ ok: false, text: 'Please enter your name.' });
    if (phone && !/^[6-9]\d{9}$/.test(phone)) return setStatus({ ok: false, text: 'Enter a valid 10-digit mobile number.' });
    setBusy(true);
    const { error } = await authClient.updateUser({ name: name.trim(), phoneNumber: phone ? `+91${phone}` : undefined } as { name: string });
    setBusy(false);
    if (error) return setStatus({ ok: false, text: error.message || 'Could not save your details.' });
    await refresh();
    setEditing(false);
    setStatus({ ok: true, text: 'Saved.' });
  };

  const changeEmail = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    const mail = newEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return setStatus({ ok: false, text: 'Enter a valid email address.' });
    setBusy(true);
    const { error } = await authClient.changeEmail({ newEmail: mail, callbackURL: siteUrl('/profile?email_changed=1') });
    setBusy(false);
    if (error) return setStatus({ ok: false, text: error.status === 403 ? 'Please sign in again, then retry.' : error.message || 'Could not start the email change.' });
    setNewEmail('');
    setStatus({ ok: true, text: `Check ${user.email}: confirm the change there, then verify ${mail}.` });
  };

  return (
    <section className="profile-section">
      <div className="profile-section-header">
        <h2>Your details</h2>
        {!editing && <button type="button" className="profile-edit-btn" onClick={() => setEditing(true)}>Edit</button>}
      </div>

      {editing ? (
        <form className="security-form" onSubmit={save} noValidate>
          <label className="form-field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} /></label>
          <label className="form-field">
            <span>Mobile number</span>
            <div className="form-prefix-input"><span aria-hidden="true">+91</span><input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" autoComplete="tel-national" aria-label="Mobile number" /></div>
          </label>
          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      ) : (
        <dl className="profile-info-grid">
          <div className="profile-info-item"><dt className="profile-info-label">Name</dt><dd className="profile-info-value">{user.name}</dd></div>
          <div className="profile-info-item"><dt className="profile-info-label">Email</dt><dd className="profile-info-value">{user.email} {user.emailVerified ? '✓' : '(unverified)'}</dd></div>
          <div className="profile-info-item"><dt className="profile-info-label">Mobile</dt><dd className="profile-info-value">{user.phoneNumber || '—'}</dd></div>
        </dl>
      )}

      <form className="security-form email-change" onSubmit={changeEmail} noValidate>
        <label className="form-field">
          <span>Change email</span>
          <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="new@example.com" autoComplete="email" />
        </label>
        <div className="form-actions"><button type="submit" className="btn-secondary" disabled={busy || !newEmail}>Send confirmation</button></div>
      </form>
      {status && <p className={status.ok ? 'form-success' : 'form-error'} role="status">{status.text}</p>}
    </section>
  );
}
