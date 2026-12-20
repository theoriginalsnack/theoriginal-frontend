const inrFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** ₹1,234 or ₹1,234.50 */
export const inr = (amount: number | string | null | undefined) => inrFormatter.format(Number(amount ?? 0));

/** Whole % saved, e.g. 11 for ₹650 instead of ₹730; 0 when there is no real discount. */
export const percentOff = (price: number, mrp: number) => (mrp > price && mrp > 0 ? Math.round((1 - price / mrp) * 100) : 0);

export const formatDate = (iso: string | Date | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const formatDateTime = (iso: string | Date | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
