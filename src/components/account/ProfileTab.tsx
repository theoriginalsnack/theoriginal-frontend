import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { authClient, siteUrl } from '../../lib/auth-client';
import { useAuth } from '../../context/AuthContext';
import { mobileInput } from '../../lib/phone';

/** Name, mobile number and email. Email changes are confirmed from the current inbox first. */
export default function ProfileTab() {
  const { user, refresh } = useAuth();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  // In the address bar, so the progress ring can open this form.
  const editing = params.get('edit') === '1';
  const setEditing = (on: boolean) => setParams(on ? { tab: 'profile', edit: '1' } : { tab: 'profile' }, { replace: true });
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(mobileInput(user?.phoneNumber ?? ''));
  const [newEmail, setNewEmail] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    if (name.trim().length < 2) return setStatus({ ok: false, text: 'Please enter your name.' });
    if (!phone) return setStatus({ ok: false, text: 'Please enter your mobile number.' });
    if (!/^[6-9]\d{9}$/.test(phone)) return setStatus({ ok: false, text: 'Enter a valid 10-digit mobile number.' });
    setBusy(true);
    const { error } = await authClient.updateUser({ name: name.trim(), phoneNumber: `+91${phone}` } as { name: string });
    setBusy(false);
    if (error) return setStatus({ ok: false, text: error.message || 'Could not save your details.' });
    await refresh();
    void qc.invalidateQueries({ queryKey: ['coins'] });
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
    setChangingEmail(false);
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
          <label className="form-field"><span>Name</span><input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} /></label>
          <label className="form-field">
            <span>Mobile number</span>
            <div className="form-prefix-input"><span aria-hidden="true">+91</span><input value={phone} onChange={(e) => setPhone(mobileInput(e.target.value))} inputMode="numeric" autoComplete="tel-national" aria-label="Mobile number" required /></div>
          </label>
          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      ) : (
        <dl className="profile-info-grid">
          <div className="profile-info-item"><dt className="profile-info-label">Name</dt><dd className="profile-info-value">{user.name}</dd></div>
          <div className="profile-info-item">
            <dt className="profile-info-label">Email</dt>
            <dd className="profile-info-value">
              {user.email}
              <span className="profile-email-row">
                {user.emailVerified
                  ? <span className="profile-ok">Confirmed</span>
                  : <button type="button" className="profile-edit-btn" onClick={() => setParams({ tab: 'security' }, { replace: true })}>Confirm email</button>}
                {!changingEmail && <button type="button" className="profile-edit-btn" onClick={() => { setStatus(null); setChangingEmail(true); }}>Change email</button>}
              </span>
            </dd>
          </div>
          <div className="profile-info-item"><dt className="profile-info-label">Mobile</dt><dd className="profile-info-value">{user.phoneNumber || <button type="button" className="profile-edit-btn" onClick={() => setEditing(true)}>Add mobile number</button>}</dd></div>
        </dl>
      )}

      {changingEmail && !editing && <form className="security-form email-change" onSubmit={changeEmail} noValidate>
        <label className="form-field">
          <span>New email</span>
          <input type="email" autoFocus value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="new@example.com" autoComplete="email" />
        </label>
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={() => { setNewEmail(''); setStatus(null); setChangingEmail(false); }}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy || !newEmail}>Send confirmation</button>
        </div>
      </form>}
      {status && <p className={status.ok ? 'form-success' : 'form-error'} role="status">{status.text}</p>}
    </section>
  );
}
