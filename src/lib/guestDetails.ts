export interface GuestDetails { name: string; phone: string; email: string; zipCode: string; line1: string; line2: string; city: string; state: string }

export const EMPTY_GUEST: GuestDetails = { name: '', phone: '', email: '', zipCode: '', line1: '', line2: '', city: '', state: '' };

export type GuestErrors = Partial<Record<keyof GuestDetails, string>>;

/** Everything is required except the landmark line. Same rules as the server. */
export function guestErrors(g: GuestDetails): GuestErrors {
  const e: GuestErrors = {};
  if (g.name.trim().length < 2) e.name = 'Enter your name.';
  if (!/^[6-9]\d{9}$/.test(g.phone)) e.phone = 'Enter a valid 10-digit mobile number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g.email.trim())) e.email = 'Enter a valid email address.';
  if (!/^[1-9]\d{5}$/.test(g.zipCode)) e.zipCode = 'Enter a valid 6-digit PIN code.';
  if (g.line1.trim().length < 3) e.line1 = 'Enter your house number and street.';
  if (!g.city.trim()) e.city = 'Enter your city.';
  if (!g.state) e.state = 'Choose your state.';
  return e;
}

const DRAFT_KEY = 'to_guest_checkout';
type DraftStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const sessionStore = (): DraftStore | undefined => {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
};

/**
 * The guest's contact and address as last typed in this tab, so coming back from a failed or cancelled
 * payment ("Try again") doesn't mean typing it all again. Kept in sessionStorage: gone when the tab closes.
 */
export function loadGuestDraft(storage: DraftStore | undefined = sessionStore()): GuestDetails {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(DRAFT_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return EMPTY_GUEST;
    const out = { ...EMPTY_GUEST };
    for (const k of Object.keys(EMPTY_GUEST) as (keyof GuestDetails)[]) {
      const v = (parsed as Record<string, unknown>)[k];
      if (typeof v === 'string') out[k] = v.slice(0, 200);
    }
    return out;
  } catch {
    return EMPTY_GUEST;
  }
}

export function saveGuestDraft(g: GuestDetails, storage: DraftStore | undefined = sessionStore()): void {
  try {
    if (Object.values(g).some((v) => v.trim())) storage?.setItem(DRAFT_KEY, JSON.stringify(g));
    else storage?.removeItem(DRAFT_KEY);
  } catch {
    /* storage full or blocked: the form still works, it just isn't remembered */
  }
}

/** Forget the draft once the order is paid. */
export function clearGuestDraft(storage: DraftStore | undefined = sessionStore()): void {
  try {
    storage?.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}
