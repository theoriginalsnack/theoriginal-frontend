import { useState } from 'react';
import { formatDateTime, inr } from '../../lib/format';
import { ActionButton, DataTable, PageHeader, StatusBadge } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface CancellationRow {
  id: string;
  status: string;
  reason: string | null;
  refundAmount: string;
  refundablePaise: number;
  adminRemarks: string | null;
  createdAt: string;
  user?: { name: string; email: string };
  orderItem: { quantity: number; product: { name: string }; variant: { name: string | null; sku: string } };
}

const FILTERS = ['', 'PENDING', 'APPROVED', 'REJECTED'];

export default function Cancellations() {
  const [status, setStatus] = useState('PENDING');
  const list = useAdminList<CancellationRow>('/cancellations', { status: status || undefined });
  const act = useAdminAction(({ id, action, remarks }: { id: string; action: 'approve' | 'reject'; remarks?: string }) => [`/cancellations/${id}/${action}`, { method: 'POST', body: remarks ? { remarks } : {} }]);

  return (
    <>
      <PageHeader
        title="Cancellations"
        description="Customers can ask to cancel items that haven't shipped yet."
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
        empty="No cancellation requests."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Requested', cell: (r) => formatDateTime(r.createdAt) },
          { header: 'Item', cell: (r) => `${r.orderItem.product.name} · ${r.orderItem.variant.name ?? r.orderItem.variant.sku} × ${r.orderItem.quantity}` },
          { header: 'Customer', cell: (r) => r.user?.name ?? '—' },
          { header: 'Reason', cell: (r) => r.reason ?? '—' },
          { header: 'Refund', cell: (r) => (r.refundablePaise > 0 ? inr(r.refundablePaise / 100) : 'Nothing paid (COD)') },
          { header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
          {
            header: 'Actions',
            cell: (r) =>
              r.status === 'PENDING' ? (
                <div className="adm-actions adm-actions-left">
                  <ActionButton label="Approve" tone="primary" confirm="Approve and refund this cancellation?" run={() => act.mutateAsync({ id: r.id, action: 'approve' })} />
                  <ActionButton
                    label="Reject"
                    tone="danger"
                    run={async () => {
                      const remarks = window.prompt('Why? (shown to the customer)');
                      if (remarks !== null) await act.mutateAsync({ id: r.id, action: 'reject', remarks: remarks || undefined });
                    }}
                  />
                </div>
              ) : (
                <span className="adm-muted">{r.adminRemarks ?? ''}</span>
              ),
          },
        ]}
      />
    </>
  );
}
