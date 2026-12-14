import { useState, type FormEvent } from 'react';
import type { Address, AddressInput } from '../../data/account';
import { errorMessage } from '../../lib/api';

const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

type Fields = { name: string; phone: string; line1: string; line2: string; city: string; state: string; zipCode: string };

const fromAddress = (a?: Address): Fields => ({
  name: a?.name ?? '',
  phone: (a?.phoneNumber ?? '').replace(/^\+91/, ''),
  line1: a?.line1 ?? '',
  line2: a?.line2 ?? '',
  city: a?.city ?? '',
  state: a?.state ?? '',
  zipCode: a?.zipCode ?? '',
});

/** Delivery address form (India). Validates like the backend: 10-digit mobile starting 6–9, 6-digit PIN. */
export default function AddressForm({
  initial,
  submitLabel = 'Save address',
  onSubmit,
  onCancel,
}: {
  initial?: Address;
  submitLabel?: string;
  onSubmit: (input: AddressInput) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const [f, setF] = useState<Fields>(() => fromAddress(initial));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => setF((prev) => ({ ...prev, [k]: e.target.value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (f.name.trim().length < 2) return setError('Enter the recipient’s name.');
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setError('Enter a valid 10-digit mobile number.');
    if (f.line1.trim().length < 3) return setError('Enter the house / street address.');
    if (!f.city.trim()) return setError('Enter the city.');
    if (!f.state) return setError('Choose the state.');
    if (!/^[1-9]\d{5}$/.test(f.zipCode)) return setError('Enter a valid 6-digit PIN code.');
    setBusy(true);
    try {
      await onSubmit({
        name: f.name.trim(),
        phoneNumber: `+91${f.phone}`,
        line1: f.line1.trim(),
        line2: f.line2.trim() || undefined,
        city: f.city.trim(),
        state: f.state,
        country: 'India',
        zipCode: f.zipCode,
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="address-form" onSubmit={handleSubmit} noValidate>
      <div className="address-form-grid">
        <label className="form-field">
          <span>Full name</span>
          <input value={f.name} onChange={set('name')} autoComplete="name" maxLength={120} />
        </label>
        <label className="form-field">
          <span>Mobile number</span>
          <div className="form-prefix-input">
            <span aria-hidden="true">+91</span>
            <input value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))} inputMode="numeric" autoComplete="tel-national" aria-label="10-digit mobile number" />
          </div>
        </label>
        <label className="form-field form-field-wide">
          <span>House no., building, street</span>
          <input value={f.line1} onChange={set('line1')} autoComplete="address-line1" maxLength={255} />
        </label>
        <label className="form-field form-field-wide">
          <span>Area, landmark (optional)</span>
          <input value={f.line2} onChange={set('line2')} autoComplete="address-line2" maxLength={255} />
        </label>
        <label className="form-field">
          <span>City</span>
          <input value={f.city} onChange={set('city')} autoComplete="address-level2" maxLength={120} />
        </label>
        <label className="form-field">
          <span>State</span>
          <select value={f.state} onChange={set('state')} autoComplete="address-level1">
            <option value="">Choose…</option>
            {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="form-field">
          <span>PIN code</span>
          <input value={f.zipCode} onChange={(e) => setF((p) => ({ ...p, zipCode: e.target.value.replace(/\D/g, '').slice(0, 6) }))} inputMode="numeric" autoComplete="postal-code" />
        </label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  );
}
