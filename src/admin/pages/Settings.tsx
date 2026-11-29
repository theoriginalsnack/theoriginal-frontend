import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { ActionButton, Badge, PageHeader } from '../kit';
import { useAdminAction } from '../data';

interface ShippingSettings { shippingFeeMode: 'FREE' | 'COURIER_RATE'; provider: string | null; pickupLocation: string; autoShip: boolean }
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
