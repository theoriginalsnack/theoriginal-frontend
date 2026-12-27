export interface AddressFields { name: string; phone: string; line1: string; line2: string; city: string; state: string; zipCode: string }

/** The first thing wrong with a saved-address form, and which field to send the shopper to. Same rules as the backend. */
export function addressProblem(f: AddressFields): { field: keyof AddressFields; message: string } | null {
  if (f.name.trim().length < 2) return { field: 'name', message: 'Enter the recipient’s name.' };
  if (!/^[6-9]\d{9}$/.test(f.phone)) return { field: 'phone', message: 'Enter a valid 10-digit mobile number.' };
  if (f.line1.trim().length < 3) return { field: 'line1', message: 'Enter the house / street address.' };
  if (!f.city.trim()) return { field: 'city', message: 'Enter the city.' };
  if (!f.state) return { field: 'state', message: 'Choose the state.' };
  if (!/^[1-9]\d{5}$/.test(f.zipCode)) return { field: 'zipCode', message: 'Enter a valid 6-digit PIN code.' };
  return null;
}
