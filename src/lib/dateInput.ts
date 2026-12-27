/** yyyy-mm-dd of an instant in the shopper's / admin's own time zone (what an <input type="date"> shows). */
export function toDateInput(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  // Already a picked day (what the input itself reports): keep it, don't shift it through UTC.
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * The instant a picked date stands for, in local time: its first moment, or with `endOfDay` its last one.
 * "Valid until 31 Dec" must last all of 31 Dec, not end at midnight UTC (5:30 am in India) that morning.
 */
export function fromDateInput(day: string, endOfDay = false): string {
  return new Date(`${day}T${endOfDay ? '23:59:59.999' : '00:00:00'}`).toISOString();
}

/**
 * What a date field sends: the local day it shows (a picked "yyyy-mm-dd" or a saved instant from the API),
 * as that day's first or last moment. A saved "2026-12-30T18:30:00Z" is 31 Dec in India and must stay 31 Dec.
 */
export function dateFieldValue(value: unknown, endOfDay = false): string {
  return fromDateInput(toDateInput(value), endOfDay);
}
