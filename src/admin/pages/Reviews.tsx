import { formatDate } from '../../lib/format';
import { ActionButton, Badge, DataTable, PageHeader } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface Reply { id: string; comment: string; user: { name: string } | null; replies: Reply[] }
interface ReviewRow {
  id: string; rating: number; comment: string | null; createdAt: string; isApproved: boolean; isRejected: boolean;
  product: { name: string } | null; variant: { name?: string | null } | null; user: { name: string } | null; replies: Reply[];
}

export default function Reviews() {
  const list = useAdminList<ReviewRow>('/reviews/admin/reviews');
  const act = useAdminAction(({ id, action }: { id: string; action: 'approve' | 'reject' }) => [`/reviews/${id}/${action}`, { method: 'POST' }]);
  const reply = useAdminAction(({ id, comment }: { id: string; comment: string }) => [`/reviews/${id}/replies`, { method: 'POST', body: { comment } }]);
  const removeReply = useAdminAction((replyId: string) => [`/reviews/reply/${replyId}`, { method: 'DELETE' }]);

  return (
    <>
      <PageHeader title="Reviews" description="Approve reviews before they appear (when moderation is on) and reply as the store." />
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(r) => r.id}
        empty="No reviews yet."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Date', cell: (r) => formatDate(r.createdAt) },
          { header: 'Product', cell: (r) => `${r.product?.name ?? '—'}${r.variant?.name ? ` · ${r.variant.name}` : ''}` },
          { header: 'Customer', cell: (r) => r.user?.name ?? '—' },
          { header: 'Rating', cell: (r) => <span className="adm-stars" aria-label={`${r.rating} of 5`}>{'★'.repeat(r.rating)}</span> },
          {
            header: 'Review',
            cell: (r) => (
              <>
                <span className="adm-clamp">{r.comment ?? <em className="adm-muted">No text</em>}</span>
                {r.replies.map((rep) => (
                  <span key={rep.id} className="adm-reply">
                    ↳ <strong>{rep.user?.name}</strong>: {rep.comment}{' '}
                    <button type="button" className="adm-link-btn" onClick={() => window.confirm('Delete this reply?') && removeReply.mutate(rep.id)}>delete</button>
                  </span>
                ))}
              </>
            ),
          },
          { header: 'Status', cell: (r) => (r.isApproved ? <Badge tone="good">approved</Badge> : r.isRejected ? <Badge tone="bad">rejected</Badge> : <Badge tone="warn">pending</Badge>) },
          {
            header: 'Actions',
            cell: (r) => (
              <div className="adm-actions adm-actions-left">
                {!r.isApproved && <ActionButton label="Approve" tone="primary" run={() => act.mutateAsync({ id: r.id, action: 'approve' })} />}
                {!r.isRejected && <ActionButton label="Reject" tone="danger" run={() => act.mutateAsync({ id: r.id, action: 'reject' })} />}
                <ActionButton
                  label="Reply"
                  run={async () => {
                    const comment = window.prompt('Reply as The Original:');
                    if (comment?.trim()) await reply.mutateAsync({ id: r.id, comment: comment.trim() });
                  }}
                />
              </div>
            ),
          },
        ]}
      />
    </>
  );
}
