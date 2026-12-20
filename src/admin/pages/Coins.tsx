import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import { formatDateTime, inr } from '../../lib/format';
import { COIN_RULES_KEY } from '../../data/coins';
import { useAuth } from '../../context/AuthContext';
import { ActionButton, Badge, DataTable, Field, PageHeader, SearchBox, StatCard } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface Rules { enabled: boolean; earnPercent: number; redeemCapPercent: number; expiryDays: number; welcomeCoins: number; noEarnCoupons: string[] }
interface SettingsData { current: Rules; history: (Rules & { id: string; createdAt: string; by: string | null })[] }
interface Report { issued: number; earned: number; welcome: number; addedByAdmin: number; redeemed: number; expired: number; reversed: number; outstanding: number; expiringSoon: number; customersWithCoins: number; shortfall: number }
interface Entry { id: number; type: string; amount: number; balanceAfter: number; orderId: string | null; note: string | null; createdAt: string; by: string | null; customer: { id: string; name: string; email: string } | null }
interface Customer { id: string; name: string; email: string; phoneNumber: string | null; balance: number }

const TYPES: Record<string, { label: string; tone: 'good' | 'info' | 'warn' | 'bad' | 'neutral' }> = {
  EARNED: { label: 'Earned', tone: 'good' },
  WELCOME: { label: 'Profile', tone: 'good' },
  REDEEMED: { label: 'Used', tone: 'info' },
  RETURNED: { label: 'Given back', tone: 'neutral' },
  REVERSED: { label: 'Reversed', tone: 'bad' },
  EXPIRED: { label: 'Expired', tone: 'warn' },
  ADJUSTED: { label: 'By admin', tone: 'neutral' },
};

/** TO Coins: totals, rules, manual changes and the full ledger. */
export default function Coins() {
  const { isDelightAdmin } = useAuth();
  const settings = useQuery({ queryKey: ['admin', 'coins', 'settings'], queryFn: () => api<SettingsData>('/coins/admin/settings') });
  const report = useQuery({ queryKey: ['admin', 'coins', 'report'], queryFn: () => api<Report>('/coins/admin/report') });
  const r = report.data;
  const s = settings.data;
  return (
    <>
      <PageHeader title="TO Coins" description="1 coin = ₹1 off a later order. Coins are added when an order is delivered." />
      <div className="adm-stats">
        <StatCard label="Given out" value={r?.issued ?? '—'} hint={r && `${r.earned} from orders · ${r.welcome} for profiles · ${r.addedByAdmin} added by admin`} />
        <StatCard label="Used" value={r?.redeemed ?? '—'} hint={r && `Worth ${inr(r.redeemed)} in discounts`} />
        <StatCard label="Expired" value={r?.expired ?? '—'} hint={r && `${r.expiringSoon} more expire in the next 14 days`} />
        <StatCard label="Taken back" value={r?.reversed ?? '—'} hint={r && (r.shortfall > 0 ? `${r.shortfall} could not be taken back (already spent)` : 'Cancelled, returned or removed by admin')} />
        <StatCard label="Still to be used" value={r ? inr(r.outstanding) : '—'} hint={r && `Held by ${r.customersWithCoins} customer${r.customersWithCoins === 1 ? '' : 's'}. Planned reserve: ${inr(25000)} for the first ₹5 lakh of sales`} />
      </div>
      {(settings.error || report.error) && <p className="adm-error" role="alert">{errorMessage(settings.error ?? report.error)}</p>}
      {s && <RulesForm key={s.history[0]?.id ?? 'new'} rules={s.current} canEdit={isDelightAdmin} />}
      {isDelightAdmin && <Adjust />}
      <Ledger />
      {s && s.history.length > 0 && (
        <section className="adm-card">
          <h2>Rule changes</h2>
          <p className="adm-muted">Coins keep the rules they were earned under.</p>
          <DataTable
            rows={s.history}
            rowKey={(h) => h.id}
            columns={[
              { header: 'Saved', cell: (h) => formatDateTime(h.createdAt) },
              { header: 'By', cell: (h) => h.by ?? 'Setup' },
              { header: 'Coins', cell: (h) => (h.enabled ? <Badge tone="good">on</Badge> : <Badge tone="bad">off</Badge>) },
              { header: 'Earn', cell: (h) => `${h.earnPercent}%` },
              { header: 'Max use', cell: (h) => `${h.redeemCapPercent}%` },
              { header: 'Expiry', cell: (h) => `${h.expiryDays} days` },
              { header: 'Profile', cell: (h) => h.welcomeCoins },
              { header: 'No coins with', cell: (h) => h.noEarnCoupons.join(', ') || '—' },
            ]}
          />
        </section>
      )}
    </>
  );
}

function RulesForm({ rules, canEdit }: { rules: Rules; canEdit: boolean }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ earn: String(rules.earnPercent), cap: String(rules.redeemCapPercent), days: String(rules.expiryDays), welcome: String(rules.welcomeCoins), coupons: rules.noEarnCoupons.join(', ') });
  const save = useAdminAction((body: Rules) => ['/coins/admin/settings', { method: 'PUT', body }]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const n = { earn: Number(f.earn), cap: Number(f.cap), days: Number(f.days), welcome: Number(f.welcome) };
  const valid = [f.earn, f.cap, f.days, f.welcome].every((v) => v.trim() !== '')
    && n.earn >= 0 && n.earn <= 50 && n.cap >= 0 && n.cap <= 100
    && Number.isInteger(n.days) && n.days >= 1 && n.days <= 3650
    && Number.isInteger(n.welcome) && n.welcome >= 0 && n.welcome <= 1000;
  const body = (enabled: boolean): Rules => ({ enabled, earnPercent: n.earn, redeemCapPercent: n.cap, expiryDays: n.days, welcomeCoins: n.welcome, noEarnCoupons: f.coupons.split(',').map((c) => c.trim()).filter(Boolean) });
  const submit = async (enabled: boolean) => {
    await save.mutateAsync(body(enabled));
    await qc.invalidateQueries({ queryKey: COIN_RULES_KEY });
  };
  return (
    <section className="adm-card">
      <div className="adm-row-between">
        <h2>Rules</h2>
        {rules.enabled ? <Badge tone="good">on</Badge> : <Badge tone="bad">off</Badge>}
      </div>
      <div className="adm-form">
        <fieldset disabled={!canEdit} style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 14 }}>
          <div className="adm-form-grid">
            <Field label="Coins earned (% of order)" hint="Counted before GST and delivery, after discounts."><input type="number" min={0} max={50} step="0.5" value={f.earn} onChange={set('earn')} /></Field>
            <Field label="Most a customer can use (% of order)" hint="Counted before GST. 100 = the whole balance, up to the order value."><input type="number" min={0} max={100} step="0.5" value={f.cap} onChange={set('cap')} /></Field>
            <Field label="Coins expire after (days)"><input type="number" min={1} step={1} value={f.days} onChange={set('days')} /></Field>
            <Field label="Coins for a full profile" hint="Once per account and mobile number. 0 = none."><input type="number" min={0} step={1} value={f.welcome} onChange={set('welcome')} /></Field>
          </div>
          <Field label="Coupons that earn no coins" hint="Your launch offer code goes here. Separate codes with commas."><input value={f.coupons} onChange={set('coupons')} placeholder="e.g. FIRST50" /></Field>
        </fieldset>
        {!valid && <p className="adm-error" role="alert">Coins earned goes from 0 to 50%, coins used from 0 to 100%. Days and coins must be whole numbers.</p>}
        {canEdit && (
          <div className="adm-actions adm-actions-left">
            <ActionButton label="Save rules" tone="primary" disabled={!valid} confirm="Use these rules for all new orders?" run={() => submit(rules.enabled)} />
            <ActionButton
              label={rules.enabled ? 'Turn coins off' : 'Turn coins on'}
              tone={rules.enabled ? 'danger' : undefined}
              disabled={!valid}
              confirm={rules.enabled ? 'Turn TO Coins off? Customers keep their balance but can’t earn or use coins until you turn them on again.' : 'Turn TO Coins on for customers?'}
              run={() => submit(!rules.enabled)}
            />
          </div>
        )}
        <p className="adm-muted adm-footnote">Orders already placed keep the rules they were placed under.</p>
      </div>
    </section>
  );
}

function Adjust() {
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Customer | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const found = useQuery({ queryKey: ['admin', 'coins', 'customers', q.trim()], queryFn: () => api<Customer[]>('/coins/admin/customers', { query: { q: q.trim() } }), enabled: !picked && q.trim().length >= 2 });
  const adjust = useAdminAction((body: { userId: string; amount: number; note: string }) => ['/coins/admin/adjust', { method: 'POST', body }]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMsg(null);
    const n = Number(amount);
    if (!picked) return setMsg({ ok: false, text: 'Choose a customer first.' });
    if (!Number.isInteger(n) || n === 0) return setMsg({ ok: false, text: 'Enter a whole number, e.g. 50 to add or -50 to remove.' });
    if (note.trim().length < 3) return setMsg({ ok: false, text: 'Write a short note saying why.' });
    try {
      const res = (await adjust.mutateAsync({ userId: picked.id, amount: n, note: note.trim() })) as { balance: number };
      setMsg({ ok: true, text: `Done. ${picked.name} now has ${res.balance} coins.` });
      setPicked(null); setQ(''); setAmount(''); setNote('');
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err) });
    }
  };

  return (
    <section className="adm-card">
      <h2>Add or remove coins</h2>
      <form className="adm-form" onSubmit={submit} noValidate>
        {picked ? (
          <div className="adm-row-between">
            <span><strong>{picked.name}</strong> <span className="adm-muted">{picked.email} · {picked.balance} coins now</span></span>
            <button type="button" className="adm-btn" onClick={() => setPicked(null)}>Change</button>
          </div>
        ) : (
          <>
            <Field label="Customer"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or mobile number" /></Field>
            {found.data && (
              <ul className="adm-list">
                {found.data.length === 0 && <li className="adm-muted">No account matches.</li>}
                {found.data.map((c) => (
                  <li key={c.id} className="adm-row-between">
                    <span>{c.name} <span className="adm-muted">{c.email} · {c.balance} coins</span></span>
                    <button type="button" className="adm-btn" onClick={() => setPicked(c)}>Choose</button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <div className="adm-form-grid">
          <Field label="Coins" hint="50 adds, -50 removes. The balance can’t go below 0."><input type="number" step={1} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Note (required)" hint="The customer sees this in their history."><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></Field>
        </div>
        {msg && <p className={msg.ok ? 'adm-muted' : 'adm-error'} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
        <div className="adm-actions adm-actions-left">
          <button type="submit" className="adm-btn adm-btn-primary" disabled={adjust.isPending}>{adjust.isPending ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </section>
  );
}

function Ledger() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const list = useAdminList<Entry>('/coins/admin/ledger', { search: search.trim() || undefined, type: type || undefined, limit: 25 });
  return (
    <section className="adm-card">
      <div className="adm-row-between">
        <h2>Every coin movement</h2>
        <div className="adm-page-actions">
          <select className="adm-select" value={type} onChange={(e) => { setType(e.target.value); list.setPage(1); }} aria-label="Type">
            <option value="">All types</option>
            {Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
          </select>
          <SearchBox value={search} onChange={(v) => { setSearch(v); list.setPage(1); }} placeholder="Customer, mobile or order no." />
        </div>
      </div>
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(e) => String(e.id)}
        empty="No coin movements yet."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Date', cell: (e) => formatDateTime(e.createdAt) },
          { header: 'Customer', cell: (e) => e.customer ? <>{e.customer.name}<br /><span className="adm-muted">{e.customer.email}</span></> : 'Deleted account' },
          { header: 'Type', cell: (e) => <Badge tone={TYPES[e.type]?.tone}>{TYPES[e.type]?.label ?? e.type}</Badge> },
          { header: 'Order', cell: (e) => (e.orderId ? `#${e.orderId.slice(-8).toUpperCase()}` : '—') },
          { header: 'Note', cell: (e) => [e.note, e.by && `by ${e.by}`].filter(Boolean).join(' · ') || '—' },
          { header: 'Coins', cell: (e) => (e.amount > 0 ? `+${e.amount}` : e.amount), className: 'adm-num' },
          { header: 'Balance', cell: (e) => e.balanceAfter, className: 'adm-num' },
        ]}
      />
    </section>
  );
}
