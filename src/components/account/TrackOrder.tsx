import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { useOrderTracking, type OrderTracking, type TrackedShipment } from '../../data/tracking';
import { errorMessage } from '../../lib/api';
import { formatDate, formatDateTime } from '../../lib/format';
import { STAGES, stageOf } from '../../lib/trackingMap';
import '../../styles/track-order.css';

const RouteMap = lazy(() => import('./RouteMap'));

const STAGE_LABEL = ['Order received', 'Being packed', 'Shipped', 'Out for delivery', 'Delivered'];
const HEADLINE = ['We’ve got your order', 'We’re packing your cashews', 'Your cashews are on the way', 'Out for delivery', 'Delivered'];

const orderNo = (id: string) => `Order #${id.slice(-8).toUpperCase()}`;

/** One order's journey: the map, the steps and the courier link. Opened from the Orders tab. */
export default function TrackOrder({ orderId }: { orderId: string }) {
  const q = useOrderTracking(orderId);
  return (
    <section className="profile-section">
      <Link to="/profile?tab=orders" className="to-back">← All orders</Link>
      {q.isPending ? (
        <p className="profile-empty-text">Finding your order…</p>
      ) : q.error ? (
        <p className="form-error">{errorMessage(q.error)}</p>
      ) : (
        q.data.shipments.map((s) => <Journey key={s.id} tracking={q.data} shipment={s} />)
      )}
    </section>
  );
}

function Journey({ tracking, shipment }: { tracking: OrderTracking; shipment: TrackedShipment }) {
  const stage = stageOf(shipment.status);
  if (stage < 0 || tracking.status === 'CANCELLED') {
    return (
      <div className="to-journey">
        <p className="to-sub">{orderNo(tracking.orderId)}</p>
        <h2 className="to-title">{shipment.status === 'REFUNDED' ? 'This order was refunded' : 'This order was cancelled'}</h2>
      </div>
    );
  }

  const when = (i: number) => (i === 0 ? tracking.createdAt : shipment.events.find((e) => e.status === STAGES[i])?.at);
  const stops = shipment.events.filter((e) => e.location).reverse();
  const deliveredAt = when(4);

  return (
    <div className="to-journey">
      <p className="to-sub">
        {orderNo(tracking.orderId)} · {shipment.items.map((i) => `${i.name}${i.size ? `, ${i.size}` : ''} × ${i.quantity}`).join(' · ')}
      </p>
      <h2 className="to-title">{tracking.status === 'PENDING' ? 'Waiting for payment' : HEADLINE[stage]}</h2>
      <p className="to-now">
        {stage >= 4 ? (
          deliveredAt && `Delivered on ${formatDate(deliveredAt)}`
        ) : stops[0] ? (
          <>Last seen in <strong>{stops[0].location}</strong>, {formatDateTime(stops[0].at)}</>
        ) : stage >= 2 ? (
          'It has left Palasa. The next stop shows here once the courier reports it.'
        ) : (
          'Still with us in Palasa.'
        )}
        {stage < 4 && shipment.expectedDeliveryAt && <> · Expected by {formatDate(shipment.expectedDeliveryAt)}</>}
      </p>

      {shipment.destination.lat !== null && (
        <Suspense fallback={<div className="rm-frame" />}>
          <RouteMap origin={tracking.origin} shipment={shipment} />
        </Suspense>
      )}

      {(shipment.trackingUrl || shipment.trackingNumber || shipment.courier) && (
        <div className="to-courier">
          <div>
            <strong>{shipment.courier ?? 'Courier'}</strong>
            {shipment.trackingNumber && <span>Tracking no. {shipment.trackingNumber}</span>}
          </div>
          {shipment.trackingUrl && (
            <a href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">Track on courier site</a>
          )}
        </div>
      )}

      <ol className="to-steps">
        {STAGE_LABEL.map((label, i) => {
          const at = i <= stage ? when(i) : undefined;
          return (
            <li key={label} className={i < stage || stage === 4 ? 'is-done' : i === stage ? 'is-now' : ''} aria-current={i === stage ? 'step' : undefined}>
              <strong>{label}</strong>
              {at && <span>{formatDateTime(at)}</span>}
              {i === 2 && stops.length > 0 && (
                <ul>
                  {stops.map((e) => <li key={e.at}>{e.location}<span>{formatDateTime(e.at)}</span></li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
