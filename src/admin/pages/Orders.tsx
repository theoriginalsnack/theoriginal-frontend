import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../../lib/api';
import { formatDateTime, inr } from '../../lib/format';
import { ActionButton, Badge, DataTable, Field, Modal, PageHeader, StatusBadge } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface ShipmentItem { itemId: string; quantity: number; price: string; totalPaid: string; product: { name: string }; variant: { name: string | null; sku: string } }
interface Courier {
  state: string; error: string | null; attempts: number; awbCode: string | null; courierName: string | null; courierStatus: string | null;
  courierStatusAt: string | null; labelUrl: string | null; manifestUrl: string | null; pickupScheduledAt: string | null; expectedDeliveryAt: string | null; trackingUrl: string | null;
}
interface SellerShipment { shipmentId: string; status: string; courier?: Courier; seller: { storeName: string }; shippingAddress: { name: string | null; line1: string; line2: string | null; city: string; state: string; zipCode: string; phoneNumber: string | null } | null; items: ShipmentItem[] }
interface SellerOrder { orderId: string; status: string; createdAt: string; customer: { name: string; email: string } | null; payment: { method: string; status: string } | null; totalAmount: string; shippingCharge?: string; shipments: SellerShipment[] }

/** Fulfilment moves forward one step at a time; the backend validates every transition. */
const NEXT_STATUS: Record<string, string[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'DELIVERED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  RETURN_ACCEPTED: ['RETURN_RECEIVED'],
};

export default function Orders() {
  const list = useAdminList<SellerOrder>('/orders/seller-orders', {}, (raw) => {
    const r = raw as { orders: SellerOrder[]; total: number; page: number; limit: number };
    return { items: r.orders, pagination: { total: r.total, page: r.page, totalPages: Math.ceil(r.total / (r.limit || 20)) } };
  });
  const [open, setOpen] = useState<SellerOrder | null>(null);

  return (
    <>
      <PageHeader
        title="Orders"
        description="Pack, ship and track every order. Newest first."
      />
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(o) => o.orderId}
        empty="No orders yet."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Order', cell: (o) => <button type="button" className="adm-link" onClick={() => setOpen(o)}>#{o.orderId.slice(-8).toUpperCase()}</button> },
          { header: 'Placed', cell: (o) => formatDateTime(o.createdAt) },
          { header: 'Customer', cell: (o) => o.customer?.name ?? 'Guest' },
          { header: 'Payment', cell: (o) => o.payment ? `${o.payment.method} · ${o.payment.status.toLowerCase()}` : 'COD' },
          { header: 'Status', cell: (o) => <StatusBadge status={o.shipments[0]?.status ?? o.status} /> },
          { header: 'Courier', cell: (o) => <CourierBadge courier={o.shipments[0]?.courier} /> },
          { header: 'Total', cell: (o) => inr(o.totalAmount), className: 'adm-num' },
        ]}
      />
      {open && <OrderDetail order={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function OrderDetail({ order, onClose }: { order: SellerOrder; onClose: () => void }) {
  const [shipping, setShipping] = useState<{ shipment: SellerShipment; status: string } | null>(null);
  return (
    <Modal title={`Order #${order.orderId.slice(-8).toUpperCase()}`} onClose={onClose} wide>
      <p className="adm-muted">
        {formatDateTime(order.createdAt)} · {order.customer?.name} ({order.customer?.email}) · {inr(order.totalAmount)}
      </p>
      {order.shipments.map((s) => (
        <section key={s.shipmentId} className="adm-card adm-card-flat">
          <div className="adm-row-between">
            <strong>Shipment from {s.seller.storeName}</strong>
            <StatusBadge status={s.status} />
          </div>
          {s.shippingAddress && (
            <p className="adm-muted">
              {s.shippingAddress.name} · {s.shippingAddress.phoneNumber}<br />
              {[s.shippingAddress.line1, s.shippingAddress.line2, `${s.shippingAddress.city}, ${s.shippingAddress.state} ${s.shippingAddress.zipCode}`].filter(Boolean).join(', ')}
            </p>
          )}
          <CourierPanel shipmentId={s.shipmentId} courier={s.courier} />
          <ul className="adm-list">
            {s.items.map((i) => (
              <li key={i.itemId}>{i.product.name} · {i.variant.name ?? i.variant.sku} × {i.quantity} <span className="adm-muted">({inr(i.totalPaid)})</span></li>
            ))}
          </ul>
          <div className="adm-actions adm-actions-left">
            {(NEXT_STATUS[s.status] ?? []).map((next) => (
              <button key={next} type="button" className={`adm-btn ${next === 'CANCELLED' ? 'adm-btn-danger' : 'adm-btn-primary'}`} onClick={() => setShipping({ shipment: s, status: next })}>
                Mark {next.toLowerCase().replace(/_/g, ' ')}
              </button>
            ))}
            <ActionButton
              label="Invoice PDF"
              run={async () => {
                const res = await api<{ url: string }>(`/orders/shipments/${s.shipmentId}/invoice`, { method: 'POST', body: {} });
                window.open(res.url, '_blank', 'noopener');
              }}
            />
          </div>
        </section>
      ))}
      {shipping && <ShipmentStatusDialog {...shipping} onClose={() => setShipping(null)} onDone={onClose} />}
    </Modal>
  );
}

function ShipmentStatusDialog({ shipment, status, onClose, onDone }: { shipment: SellerShipment; status: string; onClose: () => void; onDone: () => void }) {
  const [carrier, setCarrier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [error, setError] = useState('');
  const update = useAdminAction((body: Record<string, string | undefined>) => [`/orders/shipments/${shipment.shipmentId}/status`, { method: 'PATCH', body }]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'SHIPPED' && !trackingNumber.trim()) return setError('Add the courier tracking number.');
    try {
      await update.mutateAsync({ status, carrier: carrier.trim() || undefined, trackingNumber: trackingNumber.trim() || undefined });
      onClose();
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  return (
    <Modal title={`Mark as ${status.toLowerCase().replace(/_/g, ' ')}`} onClose={onClose}>
      <form className="adm-form" onSubmit={submit} noValidate>
        {(status === 'SHIPPED' || status === 'OUT_FOR_DELIVERY') && (
          <>
            <Field label="Courier"><input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="e.g. Blue Dart" /></Field>
            <Field label="Tracking number"><input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} /></Field>
          </>
        )}
        {status === 'CANCELLED' && <p className="adm-muted">The customer is refunded automatically for online payments.</p>}
        {error && <p className="adm-error" role="alert">{error}</p>}
        <div className="adm-actions">
          <button type="button" className="adm-btn" onClick={onClose}>Back</button>
          <button type="submit" className={`adm-btn ${status === 'CANCELLED' ? 'adm-btn-danger' : 'adm-btn-primary'}`} disabled={update.isPending}>Confirm</button>
        </div>
      </form>
    </Modal>
  );
}

const STATE_LABEL: Record<string, string> = {
  NOT_STARTED: 'Waiting to sync',
  ORDER_CREATED: 'At Shiprocket',
  AWB_ASSIGNED: 'AWB assigned',
  PICKUP_SCHEDULED: 'Pickup scheduled',
  NEEDS_ATTENTION: 'Needs attention',
  CANCELLED: 'Cancelled at courier',
  SKIPPED: 'Not shipped via courier',
};

function CourierBadge({ courier }: { courier?: Courier }) {
  if (!courier) return <span className="adm-muted">—</span>;
  const tone = courier.state === 'NEEDS_ATTENTION' ? 'bad' : courier.state === 'PICKUP_SCHEDULED' ? 'good' : 'neutral';
  return <Badge tone={tone}>{courier.courierStatus ?? STATE_LABEL[courier.state] ?? courier.state}</Badge>;
}

/** Shiprocket sync status for one shipment, with label/manifest links and recovery actions. */
function CourierPanel({ shipmentId, courier }: { shipmentId: string; courier?: Courier }) {
  const retry = useAdminAction(() => [`/shipping/shipments/${shipmentId}/retry`, { method: 'POST' }]);
  const refresh = useAdminAction(() => [`/shipping/shipments/${shipmentId}/refresh-tracking`, { method: 'POST' }]);
  if (!courier) return null;
  return (
    <div className="adm-courier">
      <div className="adm-row-between">
        <span>
          <strong>Courier:</strong> {courier.courierName ?? 'not assigned yet'}
          {courier.awbCode && <> · AWB <code>{courier.awbCode}</code></>}
        </span>
        <CourierBadge courier={courier} />
      </div>
      <p className="adm-muted">
        {STATE_LABEL[courier.state] ?? courier.state}
        {courier.pickupScheduledAt && <> · pickup {formatDateTime(courier.pickupScheduledAt)}</>}
        {courier.expectedDeliveryAt && <> · expected {formatDateTime(courier.expectedDeliveryAt)}</>}
        {courier.courierStatusAt && <> · updated {formatDateTime(courier.courierStatusAt)}</>}
      </p>
      {courier.error && <p className="form-error">{courier.error}</p>}
      <div className="adm-actions adm-actions-left">
        {courier.labelUrl && <a className="adm-btn" href={courier.labelUrl} target="_blank" rel="noopener noreferrer">Shipping label</a>}
        {courier.manifestUrl && <a className="adm-btn" href={courier.manifestUrl} target="_blank" rel="noopener noreferrer">Manifest</a>}
        {courier.trackingUrl && <a className="adm-btn" href={courier.trackingUrl} target="_blank" rel="noopener noreferrer">Track ↗</a>}
        {courier.state === 'NEEDS_ATTENTION' && (
          <ActionButton label="Retry sync" tone="primary" confirm="Retry sending this shipment to Shiprocket? It checks what already happened first, so nothing is charged twice." run={() => retry.mutateAsync(undefined)} />
        )}
        {courier.awbCode && <ActionButton label="Refresh tracking" run={() => refresh.mutateAsync(undefined)} />}
      </div>
    </div>
  );
}
