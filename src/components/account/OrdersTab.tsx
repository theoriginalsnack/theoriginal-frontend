import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import TrackOrder from './TrackOrder';
import '../../styles/coins.css';
import { useMyOrders, useOrderActions, ORDER_STATUS_LABEL, SHIPMENT_STATUS_LABEL, formatAddress, type Order, type Shipment, type ShipmentItem } from '../../data/account';
import { errorMessage } from '../../lib/api';
import { formatDate, inr } from '../../lib/format';
import { mediaUrl } from '../../lib/env';

const CANCELLABLE = new Set(['PENDING', 'PROCESSING']);
const RETURN_WINDOW_DEFAULT_DAYS = 7;

const canReturn = (item: ShipmentItem) => {
  if (item.status !== 'DELIVERED' || item.orderItem.productVariant.isRtAllowed === false) return false;
  const windowDays = item.orderItem.productVariant.returnWindow ?? RETURN_WINDOW_DEFAULT_DAYS;
  return !item.deliveryDate || Date.now() - new Date(item.deliveryDate).getTime() < windowDays * 86_400_000;
};

export default function OrdersTab() {
  const orders = useMyOrders();
  const [returning, setReturning] = useState<ShipmentItem | null>(null);
  const tracked = useSearchParams()[0].get('track');
  if (tracked) return <TrackOrder orderId={tracked} />;

  if (orders.isPending) return <p className="profile-empty-text">Loading your orders…</p>;
  if (orders.error) return <p className="form-error">{errorMessage(orders.error)}</p>;
  const list = orders.data?.items ?? [];

  return (
    <section className="profile-section">
      <div className="profile-section-header"><h2>Your orders</h2></div>
      {list.length === 0 ? (
        <div className="profile-empty">
          <p className="profile-empty-text">You haven't placed an order yet.</p>
          <Link to="/products" className="btn-primary">Shop cashews</Link>
        </div>
      ) : (
        <ul className="profile-orders-list">
          {list.map((order) => <OrderCard key={order.id} order={order} onReturn={setReturning} />)}
        </ul>
      )}
      {returning && <ReturnDialog item={returning} onClose={() => setReturning(null)} />}
    </section>
  );
}

function OrderCard({ order, onReturn }: { order: Order; onReturn: (item: ShipmentItem) => void }) {
  return (
    <li className="profile-order-card">
      <div className="profile-order-header">
        <div>
          <span className="profile-order-id">Order #{order.id.slice(-8).toUpperCase()}</span>
          <span className="profile-order-date">{formatDate(order.createdAt)}</span>
        </div>
        <span className={`status-pill status-${order.status.toLowerCase()}`}>{ORDER_STATUS_LABEL[order.status] ?? order.status}</span>
      </div>
      {order.shipments.map((s) => <ShipmentBlock key={s.id} shipment={s} onReturn={onReturn} />)}
      <div className="profile-order-footer">
        {order.coupon && <span>Coupon {order.coupon.code}</span>}
        {order.coins && order.status !== 'PENDING' && order.status !== 'CANCELLED' && (order.coins.used > 0 || order.coins.toEarn > 0) && (
          <span>
            TO Coins: {[
              order.coins.used > 0 && `${order.coins.used} used`,
              order.coins.earned > 0 ? `${order.coins.earned} earned` : order.coins.toEarn > 0 && order.coins.reversed === 0 && `${order.coins.toEarn} when delivered`,
            ].filter(Boolean).join(' · ')}
          </span>
        )}
        {order.status !== 'PENDING' && order.status !== 'CANCELLED' && <Link to={`/profile?tab=orders&track=${order.id}`} className="profile-edit-btn">Track order</Link>}
        <span className="profile-order-total">Total {inr(order.totalAmount)}</span>
      </div>
    </li>
  );
}

function ShipmentBlock({ shipment, onReturn }: { shipment: Shipment; onReturn: (item: ShipmentItem) => void }) {
  const { requestCancellation } = useOrderActions();
  const [error, setError] = useState('');
  const cancellable = shipment.shipmentItems.filter((i) => CANCELLABLE.has(i.status) && i.orderItem.productVariant.isCancellationAllowed !== false);

  const cancel = async () => {
    // null = the shopper dismissed the dialog; an empty string = cancel without giving a reason.
    const reason = window.prompt('Cancel these items? Tell us why (optional):');
    if (reason === null) return;
    setError('');
    try {
      await requestCancellation.mutateAsync({ shipmentId: shipment.id, shipmentItemIds: cancellable.map((i) => i.id), reason: reason || undefined });
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="profile-shipment">
      {shipment.shippingAddressSnapshot?.line1 && (
        <p className="profile-shipment-address">Delivering to {formatAddress(shipment.shippingAddressSnapshot as Parameters<typeof formatAddress>[0])}</p>
      )}
      <ul className="profile-order-items">
        {shipment.shipmentItems.map((item) => {
          const v = item.orderItem.productVariant;
          return (
            <li key={item.id} className="profile-order-item">
              {v.media[0]?.url && <img src={mediaUrl(v.media[0].url)} alt="" width={48} height={48} loading="lazy" />}
              <div className="profile-order-item-info">
                <Link to={`/products/${v.product.slug}`}>{v.product.name}</Link>
                <span>{v.name} × {item.quantity}</span>
              </div>
              <span className={`status-pill status-${item.status.toLowerCase()}`}>{SHIPMENT_STATUS_LABEL[item.status] ?? item.status}</span>
              {canReturn(item) && (
                <button type="button" className="profile-edit-btn" onClick={() => onReturn(item)}>Return</button>
              )}
            </li>
          );
        })}
      </ul>
      {cancellable.length > 0 && (
        <button type="button" className="profile-remove-btn" onClick={cancel} disabled={requestCancellation.isPending}>
          {requestCancellation.isPending ? 'Requesting…' : 'Cancel items'}
        </button>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

function ReturnDialog({ item, onClose }: { item: ShipmentItem; onClose: () => void }) {
  const { requestReturn } = useOrderActions();
  const [reason, setReason] = useState('');
  const [refundMode, setRefundMode] = useState<'ORIGINAL_SOURCE' | 'STORE_COUPON'>('ORIGINAL_SOURCE');
  const [upiId, setUpiId] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (reason.trim().length < 10) return setError('Please describe the problem (at least 10 characters).');
    if (upiId && !/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(upiId.trim())) return setError('Enter a valid UPI ID, e.g. name@bank.');
    if (images.some((f) => f.size > 5 * 1024 * 1024)) return setError('Each photo must be under 5 MB.');
    try {
      await requestReturn.mutateAsync({ shipmentItemId: item.id, reason: reason.trim(), refundMode, upiId: upiId.trim() || undefined, images });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="return-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="dialog" onSubmit={submit} noValidate>
        <h3 id="return-title">Return {item.orderItem.productVariant.product.name}</h3>
        <label className="form-field">
          <span>What went wrong?</span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={2000} />
        </label>
        <fieldset className="form-field">
          <legend>Refund to</legend>
          <label className="radio-row"><input type="radio" checked={refundMode === 'ORIGINAL_SOURCE'} onChange={() => setRefundMode('ORIGINAL_SOURCE')} /> Original payment method</label>
          <label className="radio-row"><input type="radio" checked={refundMode === 'STORE_COUPON'} onChange={() => setRefundMode('STORE_COUPON')} /> Store credit coupon</label>
        </fieldset>
        <label className="form-field">
          <span>UPI ID (optional)</span>
          <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@bank" autoComplete="off" />
        </label>
        <label className="form-field">
          <span>Photos of the pack (up to 5, JPG/PNG/WEBP)</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(e) => setImages(Array.from(e.target.files ?? []).slice(0, 5))} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={requestReturn.isPending}>{requestReturn.isPending ? 'Sending…' : 'Request return'}</button>
        </div>
      </form>
    </div>
  );
}
