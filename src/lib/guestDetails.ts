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
