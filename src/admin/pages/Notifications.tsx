import { formatDateTime } from '../../lib/format';
import { ActionButton, DataTable, PageHeader } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface Notification { id: string; title?: string; message: string; type?: string; isRead: boolean; createdAt: string }

export default function Notifications() {
  const list = useAdminList<Notification>('/notifications');
  const markRead = useAdminAction((id: string) => [`/notifications/${id}/read`, { method: 'POST' }]);
  const markAll = useAdminAction(() => ['/notifications/mark-all-read', { method: 'POST' }]);
  const remove = useAdminAction((id: string) => [`/notifications/${id}`, { method: 'DELETE' }]);
  return (
    <>
      <PageHeader title="Notifications" actions={<ActionButton label="Mark all read" run={() => markAll.mutateAsync(undefined)} />} />
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(n) => n.id}
        empty="You're all caught up."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'When', cell: (n) => formatDateTime(n.createdAt) },
          { header: 'Message', cell: (n) => <span className={n.isRead ? 'adm-muted' : ''}>{n.title ? <strong>{n.title}: </strong> : null}{n.message}</span> },
          { header: '', cell: (n) => <div className="adm-actions adm-actions-left">{!n.isRead && <ActionButton label="Mark read" run={() => markRead.mutateAsync(n.id)} />}<ActionButton label="Delete" tone="danger" run={() => remove.mutateAsync(n.id)} /></div> },
        ]}
      />
    </>
  );
}
