import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { inr } from '../../lib/format';
import { ActionButton, Badge, DataTable, FormDialog, PageHeader } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface SellerRow { id: string; sellerId: string; userId: string; storeName: string; name: string; email: string; isBanned: boolean; platformName: string }
interface Influencer { id: string; name: string; referralCode: string; commissionType: 'PERCENTAGE' | 'FLAT' | null; commissionValue: string | null; totalEarned: string; totalSettled: string; pendingBalance: string; isActive: boolean }

export default function Marketplace() {
  const [tab, setTab] = useState<'sellers' | 'influencers'>('sellers');
  return (
    <>
      <PageHeader title="Sellers & influencers" description="Stores that sell on the platform, and creators who earn commission through referral links." />
      <div className="adm-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'sellers'} className={`adm-tab ${tab === 'sellers' ? 'is-active' : ''}`} onClick={() => setTab('sellers')}>Sellers</button>
        <button type="button" role="tab" aria-selected={tab === 'influencers'} className={`adm-tab ${tab === 'influencers' ? 'is-active' : ''}`} onClick={() => setTab('influencers')}>Influencers</button>
      </div>
      {tab === 'sellers' ? <Sellers /> : <Influencers />}
    </>
  );
}

function Sellers() {
  const list = useAdminList<SellerRow>('/sellerinfo');
  const platforms = useQuery({ queryKey: ['admin', 'platforms'], queryFn: () => api<{ id: string; name: string }[]>('/platform') });
  const [adding, setAdding] = useState(false);
  const create = useAdminAction((body: Record<string, unknown>) => ['/sellers', { method: 'POST', body }]);
  return (
    <section className="adm-card">
      <div className="adm-row-between"><h2>Sellers</h2><button type="button" className="adm-btn adm-btn-primary" onClick={() => setAdding(true)}>Add seller</button></div>
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(s) => s.sellerId}
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Store', cell: (s) => s.storeName },
          { header: 'Owner', cell: (s) => `${s.name} · ${s.email}` },
          { header: 'Platform', cell: (s) => s.platformName },
          { header: 'Status', cell: (s) => (s.isBanned ? <Badge tone="bad">banned</Badge> : <Badge tone="good">active</Badge>) },
        ]}
      />
      {adding && (
        <FormDialog
          title="Add seller"
          fields={[
            { name: 'storeName', label: 'Store name', required: true },
            { name: 'userEmail', label: 'Owner account email', type: 'email', required: true, hint: 'They must already have an account.' },
            { name: 'platformId', label: 'Platform', type: 'select', required: true, options: (platforms.data ?? []).map((p) => ({ value: p.id, label: p.name })) },
          ]}
          initial={{ platformId: platforms.data?.[0]?.id }}
          onClose={() => setAdding(false)}
          onSubmit={async (v) => {
            const users = await api<{ items: { id: string; email: string }[] }>('/users', { query: { search: String(v.userEmail), limit: 5 } });
            const user = users.items.find((u) => u.email.toLowerCase() === String(v.userEmail).toLowerCase());
            if (!user) throw new Error('No account with that email. Ask them to sign up first.');
            await create.mutateAsync({ storeName: v.storeName, platformId: v.platformId, userId: user.id });
          }}
        />
      )}
    </section>
  );
}

function Influencers() {
  const list = useQuery({ queryKey: ['admin', '/influencer'], queryFn: () => api<Influencer[]>('/influencer') });
  const [editing, setEditing] = useState<Influencer | 'new' | null>(null);
  const save = useAdminAction(({ id, body }: { id?: string; body: object }) => (id ? [`/influencer/${id}`, { method: 'PUT', body }] : ['/influencer', { method: 'POST', body }]));
  const deactivate = useAdminAction((id: string) => [`/influencer/${id}`, { method: 'DELETE' }]);
  const reactivate = useAdminAction((id: string) => [`/influencer/${id}/reactivate`, { method: 'PATCH' }]);
  const settle = useAdminAction(({ id, additionalAmount }: { id: string; additionalAmount: number }) => [`/influencer/${id}/settlement`, { method: 'PUT', body: { additionalAmount } }]);
  return (
    <section className="adm-card">
      <div className="adm-row-between"><h2>Influencers</h2><button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing('new')}>Add influencer</button></div>
      <DataTable
        rows={list.data ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(i) => i.id}
        empty="No influencers yet."
        columns={[
          { header: 'Name', cell: (i) => i.name },
          { header: 'Referral link', cell: (i) => <code className="adm-code">{`${window.location.origin}/?ref=${i.referralCode}`}</code> },
          { header: 'Commission', cell: (i) => (i.commissionType === 'PERCENTAGE' ? `${Number(i.commissionValue)}%` : i.commissionType === 'FLAT' ? inr(i.commissionValue) : '—') },
          { header: 'Earned', cell: (i) => inr(i.totalEarned), className: 'adm-num' },
          { header: 'Owed', cell: (i) => inr(i.pendingBalance), className: 'adm-num' },
          { header: 'Status', cell: (i) => (i.isActive ? <Badge tone="good">active</Badge> : <Badge>inactive</Badge>) },
          {
            header: 'Actions',
            cell: (i) => (
              <div className="adm-actions adm-actions-left">
                <button type="button" className="adm-btn" onClick={() => setEditing(i)}>Edit</button>
                {Number(i.pendingBalance) > 0 && (
                  <ActionButton
                    label="Record payout"
                    run={async () => {
                      const amount = Number(window.prompt(`Amount paid to ${i.name} (owed ${inr(i.pendingBalance)}):`, String(Number(i.pendingBalance))));
                      if (amount > 0) await settle.mutateAsync({ id: i.id, additionalAmount: amount });
                    }}
                  />
                )}
                {i.isActive ? <ActionButton label="Deactivate" tone="danger" confirm={`Deactivate ${i.name}? Their link stops earning.`} run={() => deactivate.mutateAsync(i.id)} /> : <ActionButton label="Reactivate" run={() => reactivate.mutateAsync(i.id)} />}
              </div>
            ),
          },
        ]}
      />
      {editing && (
        <FormDialog
          title={editing === 'new' ? 'New influencer' : `Edit ${editing.name}`}
          initial={editing === 'new' ? { isActive: true, commissionType: 'PERCENTAGE' } : { ...editing, commissionValue: Number(editing.commissionValue ?? 0) }}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'commissionType', label: 'Commission', type: 'select', required: true, options: [{ value: 'PERCENTAGE', label: 'Percentage of order' }, { value: 'FLAT', label: 'Flat amount per order' }] },
            { name: 'commissionValue', label: 'Commission value', type: 'number', required: true, step: '0.01' },
            { name: 'isActive', label: 'Active', type: 'checkbox' },
          ]}
          onClose={() => setEditing(null)}
          onSubmit={(body) => save.mutateAsync({ id: editing === 'new' ? undefined : editing.id, body })}
        />
      )}
    </section>
  );
}
