import { useState, type FormEvent, type ReactNode } from 'react';
import { api, errorMessage } from '../lib/api';
import { needsStepUp } from './data';
import { dateFieldValue, toDateInput } from '../lib/dateInput';

/** Admin UI primitives every admin page is built from (data hooks live in ./data). */

// ── Step-up MFA ──────────────────────────────────────────────────────────────

export function StepUpDialog({ onVerified, onClose }: { onVerified: () => void; onClose: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code from your authenticator app.');
    setBusy(true);
    setError('');
    try {
      await api('/admin/mfa/step-up-verify', { method: 'POST', body: { code } });
      onVerified();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Confirm it's you" onClose={onClose}>
      <form onSubmit={submit} className="adm-form" noValidate>
        <p className="adm-muted">This action needs a fresh code from your authenticator app.</p>
        <Field label="Authentication code">
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus />
        </Field>
        {error && <p className="adm-error" role="alert">{error}</p>}
        <div className="adm-actions">
          <button type="button" className="adm-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={busy}>{busy ? 'Checking…' : 'Verify'}</button>
        </div>
      </form>
    </Modal>
  );
}

// ── UI primitives ────────────────────────────────────────────────────────────

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="adm-page-header">
      <div>
        <h1>{title}</h1>
        {description && <p className="adm-muted">{description}</p>}
      </div>
      {actions && <div className="adm-page-actions">{actions}</div>}
    </header>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="adm-stat">
      <span className="adm-stat-label">{label}</span>
      <span className="adm-stat-value">{value}</span>
      {hint && <span className="adm-stat-hint">{hint}</span>}
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info' }) {
  return <span className={`adm-badge adm-badge-${tone}`}>{children}</span>;
}

const STATUS_TONE: Record<string, 'neutral' | 'good' | 'warn' | 'bad' | 'info'> = {
  CONFIRMED: 'info', PENDING: 'warn', PROCESSING: 'info', SHIPPED: 'info', OUT_FOR_DELIVERY: 'info', DELIVERED: 'good',
  CANCELLED: 'bad', CANCELLATION_REQUESTED: 'warn', RETURN_REQUESTED: 'warn', RETURN_ACCEPTED: 'info', RETURN_REJECTED: 'bad',
  RETURN_RECEIVED: 'info', REFUNDED: 'good', ACCEPTED: 'info', REJECTED: 'bad', APPROVED: 'good', ACTIVE: 'good', LOCKED: 'bad',
  COMPLETED: 'good', FAILED: 'bad', SUCCESS: 'good',
};
export function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return <Badge>—</Badge>;
  return <Badge tone={STATUS_TONE[status] ?? 'neutral'}>{status.replace(/_/g, ' ').toLowerCase()}</Badge>;
}

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  isLoading,
  error,
  empty = 'Nothing here yet.',
  page,
  hasMore,
  onPage,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  isLoading?: boolean;
  error?: unknown;
  empty?: string;
  page?: number;
  hasMore?: boolean;
  onPage?: (page: number) => void;
}) {
  if (error) return <p className="adm-error" role="alert">{errorMessage(error)}</p>;
  return (
    <div className="adm-table-wrap">
      <table className="adm-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.header} scope="col" className={c.className}>{c.header}</th>)}</tr>
        </thead>
        <tbody>
          {isLoading && rows.length === 0 ? (
            <tr><td colSpan={columns.length} className="adm-table-empty">Loading…</td></tr>
          ) : rows.length === 0 ? (
            <tr><td colSpan={columns.length} className="adm-table-empty">{empty}</td></tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((c) => <td key={c.header} data-label={c.header} className={c.className}>{c.cell(row)}</td>)}
              </tr>
            ))
          )}
        </tbody>
      </table>
      {onPage && page !== undefined && (page > 1 || hasMore) && (
        <div className="adm-pager">
          <button type="button" className="adm-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>← Previous</button>
          <span className="adm-muted">Page {page}</span>
          <button type="button" className="adm-btn" disabled={!hasMore} onClick={() => onPage(page + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="adm-modal-overlay" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`adm-modal ${wide ? 'adm-modal-wide' : ''}`}>
        <div className="adm-modal-head">
          <h2>{title}</h2>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="adm-field">
      <span className="adm-field-label">{label}</span>
      {children}
      {hint && <span className="adm-field-hint">{hint}</span>}
    </label>
  );
}

/** A button that asks before running a (possibly destructive) action and shows its error inline. */
export function ActionButton({
  label,
  confirm,
  run,
  tone,
  disabled,
}: {
  label: string;
  confirm?: string;
  run: () => Promise<unknown>;
  tone?: 'primary' | 'danger';
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [stepUp, setStepUp] = useState(false);
  // After a successful step-up the action is retried without asking to confirm again.
  const go = async (retry = false) => {
    if (!retry && confirm && !window.confirm(confirm)) return;
    setBusy(true);
    try {
      await run();
    } catch (err) {
      if (needsStepUp(err)) setStepUp(true);
      else window.alert(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className={`adm-btn ${tone ? `adm-btn-${tone}` : ''}`} onClick={() => void go()} disabled={busy || disabled}>
        {busy ? '…' : label}
      </button>
      {stepUp && <StepUpDialog onClose={() => setStepUp(false)} onVerified={() => { setStepUp(false); void go(true); }} />}
    </>
  );
}

/** Generic create/edit form in a modal. Each field is a text/number/select/textarea/checkbox input. */
export type FormFieldSpec =
  | { name: string; label: string; type?: 'text' | 'number' | 'email' | 'textarea'; required?: boolean; hint?: string; step?: string }
  /** endOfDay: the date means "through this day" (e.g. valid until), so it is sent as the day's last moment. */
  | { name: string; label: string; type: 'date'; required?: boolean; hint?: string; endOfDay?: boolean }
  | { name: string; label: string; type: 'select'; options: { value: string; label: string }[]; required?: boolean; hint?: string }
  | { name: string; label: string; type: 'checkbox'; hint?: string }
  | { name: string; label: string; type: 'file'; accept: string; hint?: string };

export type FormValues = Record<string, string | number | boolean | File | undefined>;

export function FormDialog({
  title,
  fields,
  initial,
  submitLabel = 'Save',
  onSubmit,
  onClose,
}: {
  title: string;
  fields: FormFieldSpec[];
  initial?: object;
  submitLabel?: string;
  onSubmit: (values: FormValues) => Promise<unknown>;
  onClose: () => void;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(() => ({ ...(initial as Record<string, unknown> | undefined) }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const out: FormValues = {};
    for (const f of fields) {
      const v = values[f.name];
      if (f.type === 'file') {
        out[f.name] = v instanceof File ? v : undefined;
        continue;
      }
      if (f.type === 'checkbox') {
        out[f.name] = Boolean(v);
        continue;
      }
      const s = v === undefined || v === null ? '' : String(v).trim();
      if (!s) {
        if ('required' in f && f.required) return setError(`${f.label} is required.`);
        out[f.name] = undefined;
        continue;
      }
      if (f.type === 'number') {
        const n = Number(s);
        if (!Number.isFinite(n)) return setError(`${f.label} must be a number.`);
        out[f.name] = n;
      } else if (f.type === 'date') {
        // An untouched field still holds the saved instant: send the local day it shows, not its UTC date.
        out[f.name] = dateFieldValue(s, f.endOfDay);
      } else {
        out[f.name] = s;
      }
    }
    setBusy(true);
    try {
      await onSubmit(out);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const set = (name: string, v: unknown) => setValues((prev) => ({ ...prev, [name]: v }));

  return (
    <Modal title={title} onClose={onClose}>
      <form className="adm-form" onSubmit={submit} noValidate>
        {fields.map((f) => {
          const raw = values[f.name];
          if (f.type === 'checkbox') {
            return (
              <label key={f.name} className="adm-check">
                <input type="checkbox" checked={Boolean(raw)} onChange={(e) => set(f.name, e.target.checked)} /> {f.label}
              </label>
            );
          }
          if (f.type === 'file') {
            return (
              <Field key={f.name} label={f.label} hint={f.hint}>
                <input type="file" accept={f.accept} onChange={(e) => set(f.name, e.target.files?.[0])} />
              </Field>
            );
          }
          const value = raw === undefined || raw === null ? '' : f.type === 'date' ? toDateInput(raw) : String(raw);
          return (
            <Field key={f.name} label={f.label + ('required' in f && f.required ? ' *' : '')} hint={f.hint}>
              {f.type === 'select' ? (
                <select value={value} onChange={(e) => set(f.name, e.target.value)}>
                  <option value="">Choose…</option>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea value={value} onChange={(e) => set(f.name, e.target.value)} rows={3} />
              ) : (
                <input type={f.type ?? 'text'} step={'step' in f ? f.step : undefined} value={value} onChange={(e) => set(f.name, e.target.value)} />
              )}
            </Field>
          );
        })}
        {error && <p className="adm-error" role="alert">{error}</p>}
        <div className="adm-actions">
          <button type="button" className="adm-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input type="search" className="adm-search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />;
}
