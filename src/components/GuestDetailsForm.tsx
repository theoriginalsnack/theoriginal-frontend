import { useEffect } from 'react';
import { INDIAN_STATES } from '../data/states';
import { usePincodePlace } from '../lib/pincode';
import type { GuestDetails, GuestErrors } from '../lib/guestDetails';
import { mobileInput } from '../lib/phone';

/** Contact + delivery fields for ordering without an account. The checkout page owns the values and the errors. */
export default function GuestDetailsForm({ value, errors, onChange }: { value: GuestDetails; errors: GuestErrors; onChange: (next: GuestDetails) => void }) {
  const set = (k: keyof GuestDetails, v: string) => onChange({ ...value, [k]: v });
  const digits = (v: string, n: number) => v.replace(/\D/g, '').slice(0, n);
  const props = (k: keyof GuestDetails) => ({
    id: `guest-${k}`,
    value: value[k],
    required: k !== 'line2',
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `guest-${k}-error` : undefined,
  });
  // PIN typed → fill the state, and the city if it's still empty.
  const place = usePincodePlace(value.zipCode);
  useEffect(() => {
    if (place) onChange({ ...value, state: place.state || value.state, city: value.city.trim() ? value.city : place.city });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a new PIN resolves
  }, [place]);
  const err = (k: keyof GuestDetails) => errors[k] && <span id={`guest-${k}-error`} className="co-field-error">{errors[k]}</span>;

  return (
    <div className="address-form">
      <div className="address-form-grid">
        <label className="form-field">
          <span>Full name</span>
          <input {...props('name')} onChange={(e) => set('name', e.target.value)} autoComplete="name" maxLength={120} />
          {err('name')}
        </label>
        <label className="form-field">
          <span>Mobile number</span>
          <div className="form-prefix-input">
            <span aria-hidden="true">+91</span>
            <input {...props('phone')} onChange={(e) => set('phone', mobileInput(e.target.value))} inputMode="numeric" autoComplete="tel-national" aria-label="10-digit mobile number" />
          </div>
          {err('phone')}
        </label>
        <label className="form-field form-field-wide">
          <span>Email</span>
          <input {...props('email')} type="email" onChange={(e) => set('email', e.target.value)} autoComplete="email" maxLength={200} />
          {err('email')}
        </label>
        <label className="form-field form-field-wide">
          <span>House no., building, street</span>
          <input {...props('line1')} onChange={(e) => set('line1', e.target.value)} autoComplete="address-line1" maxLength={255} />
          {err('line1')}
        </label>
        <label className="form-field form-field-wide">
          <span>Area, landmark (optional)</span>
          <input {...props('line2')} onChange={(e) => set('line2', e.target.value)} autoComplete="address-line2" maxLength={255} />
        </label>
        <label className="form-field">
          <span>PIN code</span>
          <input {...props('zipCode')} onChange={(e) => set('zipCode', digits(e.target.value, 6))} inputMode="numeric" autoComplete="postal-code" />
          {err('zipCode')}
          {place && !errors.zipCode && <small className="form-hint">{[place.city, place.state].filter(Boolean).join(', ')}</small>}
        </label>
        <label className="form-field">
          <span>City</span>
          <input {...props('city')} onChange={(e) => set('city', e.target.value)} autoComplete="address-level2" maxLength={120} />
          {err('city')}
        </label>
        <label className="form-field form-field-wide">
          <span>State</span>
          <select {...props('state')} onChange={(e) => set('state', e.target.value)} autoComplete="address-level1">
            <option value="">Choose…</option>
            {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {err('state')}
        </label>
      </div>
    </div>
  );
}
