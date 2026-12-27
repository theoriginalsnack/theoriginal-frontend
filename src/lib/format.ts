const inrWhole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inrPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ₹1,234 or ₹1,234.50 (never ₹1,234.5): paise always show as two digits. */
export const inr = (amount: number | string | null | undefined) => {
  const n = Number(amount ?? 0) || 0;
  return Math.round(n * 100) % 100 === 0 ? inrWhole.format(Math.round(n)) : inrPaise.format(n);
};

/** Whole % saved, e.g. 11 for ₹650 instead of ₹730; 0 when there is no real discount. */
export const percentOff = (price: number, mrp: number) => (mrp > price && mrp > 0 ? Math.round((1 - price / mrp) * 100) : 0);

export const formatDate = (iso: string | Date | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const formatDateTime = (iso: string | Date | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
