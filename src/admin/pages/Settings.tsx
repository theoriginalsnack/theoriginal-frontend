import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { ActionButton, Badge, Field, PageHeader } from '../kit';
import { mediaUrl } from '../../lib/env';
import { STORE_SETTINGS_KEY } from '../../data/storeSettings';
import '../../styles/settings.css';
import { useAdminAction } from '../data';

interface ShippingSettings {
  shippingFeeMode: 'FREE' | 'COURIER_RATE'; provider: string | null; pickupLocation: string; autoShip: boolean;
  gstRate: number; pricesIncludeGst: boolean; freeShippingAbove: number; images: Record<string, string | null>;
}
interface ShippingHealth { configured: boolean; pickup?: { name: string; pincode: string; city: string }; needsAttention?: number; waiting?: number }
interface SystemConfig { status: 'ACTIVE' | 'LOCKED' | string; reason: string | null; updatedAt: string; orderWhatsappEnabled: boolean; orderEmailEnabled: boolean }

/** Store-wide switches. Locking and unlocking need a fresh authenticator code (step-up). */
export default function Settings() {
  const config = useQuery({ queryKey: ['admin', 'system-config'], queryFn: () => api<SystemConfig>('/system-config') });
  const lock = useAdminAction((reason: string) => ['/system-config/lock', { method: 'POST', body: { reason } }]);
  const unlock = useAdminAction(() => ['/system-config/unlock', { method: 'POST' }]);
  const notify = useAdminAction(({ channel, enabled }: { channel: 'whatsapp' | 'email'; enabled: boolean }) => ['/system-config/notifications/order', { method: 'POST', body: { channel, enabled } }]);
  const c = config.data;
  const shipping = useQuery({ queryKey: ['admin', 'shipping-settings'], queryFn: () => api<ShippingSettings>('/shipping/settings') });
  const health = useQuery({ queryKey: ['admin', 'shipping-health'], queryFn: () => api<ShippingHealth>('/shipping/health'), retry: false });
  const setFeeMode = useAdminAction((mode: 'FREE' | 'COURIER_RATE') => ['/shipping/settings', { method: 'PUT', body: { shippingFeeMode: mode } }]);
  // Kept across the step-up retry so the owner isn't asked for the reason twice.
  const lockReason = useRef<string | null>(null);

  return (
    <>
      <PageHeader title="Store settings" />
      <section className="adm-card">
        <div className="adm-row-between">
          <h2>Store status</h2>
          {c && (c.status === 'LOCKED' ? <Badge tone="bad">locked</Badge> : <Badge tone="good">open</Badge>)}
        </div>
        <p className="adm-muted">
          Locking takes the whole store and API offline for everyone except store owners (for maintenance or an emergency).
          {c?.status === 'LOCKED' && c.reason && <> Reason: <strong>{c.reason}</strong>.</>}
          {c && <> Last changed {formatDateTime(c.updatedAt)}.</>}
        </p>
        <div className="adm-actions adm-actions-left">
          {c?.status === 'LOCKED' ? (
            <ActionButton label="Unlock the store" tone="primary" run={() => unlock.mutateAsync(undefined)} />
          ) : (
            <ActionButton
              label="Lock the store"
              tone="danger"
              run={async () => {
                lockReason.current ??= window.prompt('Why are you locking the store? (kept in the audit log)')?.trim() || null;
                if (!lockReason.current) return;
                await lock.mutateAsync(lockReason.current);
                lockReason.current = null;
              }}
            />
          )}
        </div>
        <p className="adm-muted adm-footnote">To pause only new orders (keeping the store browsable), set VITE_ORDERS_OPEN=false on the storefront deployment.</p>
      </section>

      <section className="adm-card">
        <div className="adm-row-between">
          <h2>Shipping</h2>
          {health.data && (health.data.configured ? <Badge tone="good">Shiprocket connected</Badge> : <Badge tone="bad">Shiprocket not configured</Badge>)}
          {health.error && <Badge tone="bad">Shiprocket unreachable</Badge>}
        </div>
        {shipping.data && (
          <>
            <p className="adm-muted">
              {shipping.data.shippingFeeMode === 'FREE'
                ? 'Customers pay nothing for shipping. Courier costs come out of your Shiprocket wallet.'
                : 'Customers pay the live courier rate for their PIN code, added to the order total at checkout.'}
            </p>
            <div className="adm-actions adm-actions-left">
              <ActionButton
                label={shipping.data.shippingFeeMode === 'FREE' ? 'Charge courier rate instead' : 'Make shipping free'}
                tone="primary"
                confirm={shipping.data.shippingFeeMode === 'FREE' ? 'Charge customers the courier rate from now on?' : 'Make shipping free for all new orders?'}
                run={() => setFeeMode.mutateAsync(shipping.data!.shippingFeeMode === 'FREE' ? 'COURIER_RATE' : 'FREE')}
              />
            </div>
            <p className="adm-muted adm-footnote">
              Ships from pickup location <strong>{shipping.data.pickupLocation}</strong>
              {health.data?.pickup && <> ({health.data.pickup.city} {health.data.pickup.pincode})</>}.
              {' '}AWB + pickup are {shipping.data.autoShip ? 'booked automatically after each order is confirmed' : 'not automatic'}.
              {health.data?.needsAttention ? <> <strong>{health.data.needsAttention}</strong> shipment(s) need attention (see Orders).</> : null}
              {health.data?.waiting ? <> {health.data.waiting} waiting to sync.</> : null}
            </p>
          </>
        )}
      </section>

      {shipping.data && <PricingSettings key={JSON.stringify([shipping.data.gstRate, shipping.data.pricesIncludeGst, shipping.data.freeShippingAbove])} s={shipping.data} />}
      {shipping.data && <SiteImages images={shipping.data.images} />}

      <section className="adm-card">
        <h2>Order notifications to customers</h2>
        {c && (
          <ul className="adm-list">
            <li className="adm-row-between">
              <span>Email updates (confirmation, shipping, delivery)</span>
              <ActionButton label={c.orderEmailEnabled ? 'Turn off' : 'Turn on'} tone={c.orderEmailEnabled ? 'danger' : 'primary'} run={() => notify.mutateAsync({ channel: 'email', enabled: !c.orderEmailEnabled })} />
            </li>
            <li className="adm-row-between">
              <span>WhatsApp updates</span>
              <ActionButton label={c.orderWhatsappEnabled ? 'Turn off' : 'Turn on'} tone={c.orderWhatsappEnabled ? 'danger' : 'primary'} run={() => notify.mutateAsync({ channel: 'whatsapp', enabled: !c.orderWhatsappEnabled })} />
            </li>
          </ul>
        )}
      </section>
    </>
  );
}

/** GST rate + whether listed prices include it, and the free-delivery threshold. */
function PricingSettings({ s }: { s: ShippingSettings }) {
  const qc = useQueryClient();
  const [rate, setRate] = useState(String(s.gstRate));
  const [inclusive, setInclusive] = useState(s.pricesIncludeGst);
  const [freeAbove, setFreeAbove] = useState(String(s.freeShippingAbove));
  const save = useAdminAction((body: Partial<ShippingSettings>) => ['/shipping/settings', { method: 'PUT', body }]);
  const r = Number(rate), f = Number(freeAbove);
  const valid = rate.trim() !== '' && r >= 0 && r <= 28 && freeAbove.trim() !== '' && f >= 0;
  const example = 730;
  return (
    <section className="adm-card">
      <h2>Prices, GST and delivery</h2>
      <div className="adm-form">
        <div className="adm-form-grid">
          <Field label="GST rate (%)" hint="Applied to the goods value after TO Box and coupon discounts.">
            <input type="number" min={0} max={28} step="0.01" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
          </Field>
          <Field label="Free delivery on orders from (₹)" hint="0 = no free-delivery threshold. Below it, the shipping setting above applies.">
            <input type="number" min={0} step="1" inputMode="numeric" value={freeAbove} onChange={(e) => setFreeAbove(e.target.value)} />
          </Field>
        </div>
        <fieldset className="adm-radio-group">
          <span className="adm-field-label">Product prices are</span>
          <label><input type="radio" name="gst-mode" checked={inclusive} onChange={() => setInclusive(true)} /> Inclusive of GST — the price shown is what the customer pays (a ₹{example} pack costs ₹{example})</label>
          <label><input type="radio" name="gst-mode" checked={!inclusive} onChange={() => setInclusive(false)} /> Before GST — GST is added at checkout (a ₹{example} pack costs ₹{(example * (1 + (r || 0) / 100)).toFixed(2)})</label>
        </fieldset>
        <div className="adm-actions adm-actions-left">
          <ActionButton
            label="Save"
            tone="primary"
            disabled={!valid}
            confirm="Apply these prices, GST and delivery settings to all new orders?"
            run={async () => {
              await save.mutateAsync({ gstRate: r, pricesIncludeGst: inclusive, freeShippingAbove: f });
              await qc.invalidateQueries({ queryKey: STORE_SETTINGS_KEY });
            }}
          />
        </div>
        <p className="adm-muted adm-footnote">Orders already placed keep the GST rule they were placed under.</p>
      </div>
    </section>
  );
}

const SLOTS: { key: string; label: string; hint: string }[] = [
  { key: 'homeWhy', label: 'Home page — “Why we made this”', hint: 'Shown beside the story text. JPG, PNG or WEBP, up to 5 MB.' },
];

/** Images for fixed places on the storefront. */
function SiteImages({ images }: { images: Record<string, string | null> }) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const upload = useAdminAction(({ slot, file }: { slot: string; file: File }) => {
    const form = new FormData();
    form.append('file', file);
    return [`/shipping/site-images/${slot}`, { method: 'PUT', body: form }];
  });
  const remove = useAdminAction((slot: string) => [`/shipping/site-images/${slot}`, { method: 'DELETE' }]);
  useEffect(() => setError(null), [images]);
  const refresh = () => qc.invalidateQueries({ queryKey: STORE_SETTINGS_KEY });
  return (
    <section className="adm-card">
      <h2>Website images</h2>
      {error && <p className="form-error" role="alert">{error}</p>}
      <ul className="adm-media-grid">
        {SLOTS.map((slot) => {
          const src = images[slot.key] ? mediaUrl(images[slot.key]) : null;
          return (
            <li key={slot.key}>
              <strong>{slot.label}</strong>
              {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : <span className="adm-muted">No image yet</span>}
              <span className="adm-field-hint">{slot.hint}</span>
              <label className="adm-btn adm-btn-primary">
                {upload.isPending ? 'Uploading…' : src ? 'Replace' : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setError(null);
                    try {
                      await upload.mutateAsync({ slot: slot.key, file });
                      await refresh();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Upload failed');
                    }
                  }}
                />
              </label>
              {src && <ActionButton label="Remove" tone="danger" confirm="Remove this image from the website?" run={async () => { await remove.mutateAsync(slot.key); await refresh(); }} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
