import { useEffect, useState, type FormEvent } from 'react';
import { usePincodePlace } from '../../lib/pincode';
import type { Address, AddressInput } from '../../data/account';
import { errorMessage } from '../../lib/api';
import { INDIAN_STATES } from '../../data/states';
import { mobileInput } from '../../lib/phone';
import { addressProblem, type AddressFields } from '../../lib/addressProblem';

type Fields = AddressFields;

const fromAddress = (a?: Partial<Address>): Fields => ({
  name: a?.name ?? '',
  phone: mobileInput(a?.phoneNumber ?? ''),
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
  initial?: Partial<Address>;
  submitLabel?: string;
  onSubmit: (input: AddressInput) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const [f, setF] = useState<Fields>(() => fromAddress(initial));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<keyof Fields | null>(null);
  const invalid = (k: keyof Fields) => ({ name: k, 'aria-invalid': bad === k || undefined, 'aria-describedby': bad === k ? 'address-form-error' : undefined });
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => setF((prev) => ({ ...prev, [k]: e.target.value }));
  // PIN typed → fill the state, and the city if it's still empty.
  const place = usePincodePlace(f.zipCode);
  useEffect(() => {
    if (place) setF((p) => ({ ...p, state: place.state || p.state, city: p.city.trim() ? p.city : place.city }));
  }, [place]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setBad(null);
    const problem = addressProblem(f);
    if (problem) {
      // Say what's wrong and put the cursor in that field (keyboard and screen-reader users land on it).
      setBad(problem.field);
      setError(problem.message);
      (e.currentTarget.elements.namedItem(problem.field) as HTMLElement | null)?.focus();
      return;
    }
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
          <input {...invalid('name')} value={f.name} onChange={set('name')} autoComplete="name" maxLength={120} />
        </label>
        <label className="form-field">
          <span>Mobile number</span>
          <div className="form-prefix-input">
            <span aria-hidden="true">+91</span>
            <input {...invalid('phone')} value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: mobileInput(e.target.value) }))} inputMode="numeric" autoComplete="tel-national" aria-label="10-digit mobile number" />
          </div>
        </label>
        <label className="form-field form-field-wide">
          <span>House no., building, street</span>
          <input {...invalid('line1')} value={f.line1} onChange={set('line1')} autoComplete="address-line1" maxLength={255} />
        </label>
        <label className="form-field form-field-wide">
          <span>Area, landmark (optional)</span>
          <input name="line2" value={f.line2} onChange={set('line2')} autoComplete="address-line2" maxLength={255} />
        </label>
        <label className="form-field">
          <span>City</span>
          <input {...invalid('city')} value={f.city} onChange={set('city')} autoComplete="address-level2" maxLength={120} />
        </label>
        <label className="form-field">
          <span>State</span>
          <select {...invalid('state')} value={f.state} onChange={set('state')} autoComplete="address-level1">
            <option value="">Choose…</option>
            {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="form-field">
          <span>PIN code</span>
          <input {...invalid('zipCode')} value={f.zipCode} onChange={(e) => setF((p) => ({ ...p, zipCode: e.target.value.replace(/\D/g, '').slice(0, 6) }))} inputMode="numeric" autoComplete="postal-code" />
          {place && <small className="form-hint">{[place.city, place.state].filter(Boolean).join(', ')}</small>}
        </label>
      </div>
      {error && <p className="form-error" role="alert" id="address-form-error">{error}</p>}
      <div className="form-actions">
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  );
}
