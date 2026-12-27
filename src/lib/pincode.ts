import { useEffect, useState } from 'react';
import { INDIAN_STATES } from '../data/states.ts';

/**
 * PIN code → city (district) and state, from India Post's public API (CORS-open, no key).
 * Only a convenience: the shopper can still type both, and nothing breaks if the API is down.
 */
export type Place = { city: string; state: string };

const norm = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '');
const ALIASES: Record<string, string> = { pondicherry: 'Puducherry', orissa: 'Odisha', uttaranchal: 'Uttarakhand' };

/** India Post's state name → our list's spelling ('' when unknown). */
export function matchState(name: string): string {
  const n = norm(name);
  return INDIAN_STATES.find((s) => norm(s) === n) ?? ALIASES[n] ?? '';
}

/** Reads the API's response; null when the PIN isn't found. */
export function placeFrom(json: unknown): Place | null {
  const r = Array.isArray(json) ? json[0] : null;
  const po = r?.Status === 'Success' && Array.isArray(r.PostOffice) ? r.PostOffice[0] : null;
  if (!po) return null;
  const state = matchState(String(po.State ?? ''));
  const city = String(po.District ?? po.Block ?? '').trim();
  return city || state ? { city, state } : null;
}

const cache = new Map<string, Promise<Place | null>>();

export function lookupPincode(pin: string): Promise<Place | null> {
  if (!/^[1-9]\d{5}$/.test(pin)) return Promise.resolve(null);
  let p = cache.get(pin);
  if (!p) {
    p = fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: AbortSignal.timeout(6000) })
      .then((r) => (r.ok ? r.json() : null))
      .then(placeFrom)
      .catch(() => {
        cache.delete(pin); // try again next time
        return null;
      });
    cache.set(pin, p);
  }
  return p;
}

/** The place for a 6-digit PIN (null while typing, loading, or not found). */
export function usePincodePlace(pin: string): Place | null {
  const [place, setPlace] = useState<{ pin: string; place: Place | null } | null>(null);
  useEffect(() => {
    let live = true;
    if (/^[1-9]\d{5}$/.test(pin)) void lookupPincode(pin).then((p) => live && setPlace({ pin, place: p }));
    return () => { live = false; };
  }, [pin]);
  return place?.pin === pin ? place.place : null;
}
