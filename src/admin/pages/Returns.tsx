import { useState } from 'react';
import { formatDateTime, inr } from '../../lib/format';
import { mediaUrl } from '../../lib/env';
import { ActionButton, DataTable, PageHeader, StatusBadge } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface ReturnRow {
  id: string;
  status: string;
  reason: string;
  refundAmount: string;
  refundMode: string;
  upiId: string | null;
  createdAt: string;
  images: { id: string; url: string }[];
  user?: { name: string; email: string };
  orderItem: { quantity: number; productVariant: { name: string | null; sku: string; product: { name: string } }; order?: { id: string } };
}

const FILTERS = ['', 'PENDING', 'ACCEPTED', 'REJECTED', 'REFUNDED'];

export default function Returns() {
  const [status, setStatus] = useState('PENDING');
  const list = useAdminList<ReturnRow>('/returns', { status: status || undefined });
  const act = useAdminAction(({ id, action, reason }: { id: string; action: string; reason?: string }) => [`/returns/${id}/${action}`, { method: 'POST', body: reason ? { reason } : {} }]);

  return (
    <>
      <PageHeader
        title="Returns"
        description="Accept a return, mark the parcel received, then refund."
        actions={
          <select className="adm-select" value={status} onChange={(e) => { setStatus(e.target.value); list.setPage(1); }} aria-label="Filter by status">
            {FILTERS.map((s) => <option key={s} value={s}>{s ? s.toLowerCase() : 'All'}</option>)}
          </select>
        }
      />
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(r) => r.id}
        empty="No return requests."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Requested', cell: (r) => formatDateTime(r.createdAt) },
          { header: 'Item', cell: (r) => `${r.orderItem.productVariant.product.name} · ${r.orderItem.productVariant.name ?? r.orderItem.productVariant.sku} × ${r.orderItem.quantity}` },
          { header: 'Customer', cell: (r) => r.user?.name ?? '—' },
          {
            header: 'Reason',
            cell: (r) => (
              <>
                <span className="adm-clamp">{r.reason}</span>
                {r.images.length > 0 && (
                  <span className="adm-thumbs">
                    {r.images.map((img) => <a key={img.id} href={mediaUrl(img.url)} target="_blank" rel="noopener noreferrer"><img loading="lazy" decoding="async" src={mediaUrl(img.url)} alt="Return evidence" /></a>)}
                  </span>
                )}
              </>
            ),
          },
          { header: 'Refund', cell: (r) => `${inr(r.refundAmount)} · ${r.refundMode === 'STORE_COUPON' ? 'store credit' : 'original'}${r.upiId ? ` · ${r.upiId}` : ''}` },
          { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
          {
            header: 'Actions',
            cell: (r) => (
              <div className="adm-actions adm-actions-left">
                {r.status === 'PENDING' && (
                  <>
                    <ActionButton label="Accept" tone="primary" run={() => act.mutateAsync({ id: r.id, action: 'accept' })} />
                    <ActionButton
                      label="Reject"
                      tone="danger"
                      run={async () => {
                        const reason = window.prompt('Reason for rejecting (shown to the customer):');
                        if (reason !== null) await act.mutateAsync({ id: r.id, action: 'reject', reason: reason || undefined });
                      }}
                    />
                  </>
                )}
                {r.status === 'ACCEPTED' && (
                  <>
                    <ActionButton label="Parcel received" run={() => act.mutateAsync({ id: r.id, action: 'received' })} />
                    <ActionButton label="Refund" tone="primary" confirm={`Refund ${inr(r.refundAmount)} now?`} run={() => act.mutateAsync({ id: r.id, action: 'refund' })} />
                  </>
                )}
              </div>
            ),
          },
        ]}
      />
    </>
  );
}
