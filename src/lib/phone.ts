/**
 * What a "+91" mobile field keeps from typed, pasted or autofilled text: the 10-digit national number.
 * A pasted "+91 98765 43210", "919876543210" or "09876543210" must not become "9198765432" / "0987654321".
 */
export function mobileInput(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
}
