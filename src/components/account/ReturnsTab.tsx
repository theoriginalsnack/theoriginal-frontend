import { useMyCancellations, useMyReturns, useOrderActions, REQUEST_STATUS_LABEL } from '../../data/account';
import { formatDate, inr } from '../../lib/format';
import { errorMessage } from '../../lib/api';

/** Return and cancellation requests with their current status. */
export default function ReturnsTab() {
  const returns = useMyReturns();
  const cancellations = useMyCancellations();
  const { cancelReturn } = useOrderActions();

  const withdraw = async (id: string) => {
    if (!window.confirm('Withdraw this return request?')) return;
    try {
      await cancelReturn.mutateAsync(id);
    } catch (err) {
      window.alert(errorMessage(err));
    }
  };

  const productName = (r: { orderItem?: { productVariant?: { name: string | null; product?: { name: string } } } }) =>
    [r.orderItem?.productVariant?.product?.name, r.orderItem?.productVariant?.name].filter(Boolean).join(' · ') || 'Item';

  return (
    <>
      <section className="profile-section">
        <div className="profile-section-header"><h2>Returns</h2></div>
        {returns.isPending ? (
          <p className="profile-empty-text">Loading…</p>
        ) : (returns.data ?? []).length === 0 ? (
          <p className="profile-empty-text">No return requests. You can request a return from a delivered order.</p>
        ) : (
          <ul className="request-list">
            {(returns.data ?? []).map((r) => (
              <li key={r.id} className="request-item">
                <div>
                  <strong>{productName(r)}</strong>
                  <span className="request-meta">{formatDate(r.createdAt)} · Refund {inr(r.refundAmount)} {r.refundMode === 'STORE_COUPON' ? 'as store credit' : 'to original payment'}</span>
                  <p className="request-reason">{r.reason}</p>
                </div>
                <div className="request-side">
                  <span className={`status-pill status-${r.status.toLowerCase()}`}>{REQUEST_STATUS_LABEL[r.status] ?? r.status}</span>
                  {r.status === 'PENDING' && (
                    <button type="button" className="profile-remove-btn" onClick={() => withdraw(r.id)} disabled={cancelReturn.isPending}>Withdraw</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="profile-section">
        <div className="profile-section-header"><h2>Cancellations</h2></div>
        {cancellations.isPending ? (
          <p className="profile-empty-text">Loading…</p>
        ) : (cancellations.data ?? []).length === 0 ? (
          <p className="profile-empty-text">No cancellation requests.</p>
        ) : (
          <ul className="request-list">
            {(cancellations.data ?? []).map((c) => (
              <li key={c.id} className="request-item">
                <div>
                  <strong>{productName(c)}</strong>
                  <span className="request-meta">{formatDate(c.createdAt)} · Refund {inr(c.refundAmount)}</span>
                  {c.reason && <p className="request-reason">{c.reason}</p>}
                  {c.adminRemarks && <p className="request-reason">Store note: {c.adminRemarks}</p>}
                </div>
                <span className={`status-pill status-${c.status.toLowerCase()}`}>{REQUEST_STATUS_LABEL[c.status] ?? c.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
