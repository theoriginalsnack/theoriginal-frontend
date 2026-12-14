import { useState } from 'react';
import { formatDate } from '../../lib/format';
import { ActionButton, Badge, DataTable, PageHeader, SearchBox } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface UserRow { id: string; email: string; name: string; createdAt: string; phoneNumber: string | null; isbanned: boolean; banReason: string | null; roles: { role?: { name: string }; name?: string }[] }

const roleNames = (u: UserRow) => u.roles.map((r) => r.role?.name ?? r.name ?? '').filter((n) => n && n !== 'USER');

export default function Customers() {
  const [search, setSearch] = useState('');
  const list = useAdminList<UserRow>('/users', { search: search || undefined, limit: 25 });
  const ban = useAdminAction(({ userId, banReason }: { userId: string; banReason: string }) => ['/users/ban', { method: 'POST', body: { userId, banReason } }]);
  const unban = useAdminAction((userId: string) => ['/users/unban', { method: 'POST', body: { userId } }]);

  return (
    <>
      <PageHeader title="Customers" description="Everyone with an account." actions={<SearchBox value={search} onChange={(v) => { setSearch(v); list.setPage(1); }} placeholder="Search name, email or phone" />} />
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(u) => u.id}
        empty="No accounts match."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Name', cell: (u) => <>{u.name} {roleNames(u).map((r) => <Badge key={r} tone="info">{r.toLowerCase().replace('_', ' ')}</Badge>)}</> },
          { header: 'Email', cell: (u) => u.email },
          { header: 'Phone', cell: (u) => u.phoneNumber ?? '—' },
          { header: 'Joined', cell: (u) => formatDate(u.createdAt) },
          { header: 'Status', cell: (u) => (u.isbanned ? <Badge tone="bad" >banned</Badge> : <Badge tone="good">active</Badge>) },
          {
            header: 'Actions',
            cell: (u) =>
              u.isbanned ? (
                <ActionButton label="Unban" run={() => unban.mutateAsync(u.id)} />
              ) : (
                <ActionButton
                  label="Ban"
                  tone="danger"
                  run={async () => {
                    const banReason = window.prompt(`Ban ${u.name}? They will be signed out and can't order. Reason (shown to them):`);
                    if (banReason?.trim()) await ban.mutateAsync({ userId: u.id, banReason: banReason.trim() });
                  }}
                />
              ),
          },
        ]}
      />
    </>
  );
}
