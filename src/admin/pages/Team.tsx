import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import { ActionButton, DataTable, PageHeader, SearchBox } from '../kit';
import { useAdminAction } from '../data';

interface Person { id?: string; userId?: string; name: string; email: string }
interface Candidate { id: string; name: string; email: string }

const idOf = (p: Person) => p.userId ?? p.id ?? '';

/** Store owners (DELIGHT_ADMIN: everything, incl. system settings) and site admins (run the store day to day). */
export default function Team() {
  const owners = useQuery({ queryKey: ['admin', 'delight-admins'], queryFn: () => api<{ adminUsers: Person[] }>('/roles/delight-admin-users') });
  const siteAdmins = useQuery({ queryKey: ['admin', 'site-admins'], queryFn: () => api<{ siteAdminUsers: Person[] }>('/site-admin/users') });
  const revokeOwner = useAdminAction((userId: string) => ['/roles/revoke-delight-admin', { method: 'POST', body: { userId } }]);
  const removeSiteAdmin = useAdminAction((userId: string) => ['/site-admin/deassign', { method: 'POST', body: { userId } }]);

  return (
    <>
      <PageHeader title="Admin team" description="Who can run the store. Everyone here must use two-factor authentication." />
      <AddMember />
      <section className="adm-card">
        <h2>Store owners</h2>
        <p className="adm-muted">Full access, including roles, permissions and locking the store.</p>
        <DataTable
          rows={owners.data?.adminUsers ?? []}
          isLoading={owners.isPending}
          error={owners.error}
          rowKey={idOf}
          columns={[
            { header: 'Name', cell: (p) => p.name },
            { header: 'Email', cell: (p) => p.email },
            { header: '', cell: (p) => <ActionButton label="Remove" tone="danger" confirm={`Remove ${p.name} as a store owner?`} run={() => revokeOwner.mutateAsync(idOf(p))} /> },
          ]}
        />
      </section>
      <section className="adm-card">
        <h2>Site admins</h2>
        <p className="adm-muted">Manage orders, products, coupons and customers.</p>
        <DataTable
          rows={siteAdmins.data?.siteAdminUsers ?? []}
          isLoading={siteAdmins.isPending}
          error={siteAdmins.error}
          rowKey={idOf}
          empty="No site admins yet."
          columns={[
            { header: 'Name', cell: (p) => p.name },
            { header: 'Email', cell: (p) => p.email },
            { header: '', cell: (p) => <ActionButton label="Remove" tone="danger" confirm={`Remove ${p.name} as a site admin?`} run={() => removeSiteAdmin.mutateAsync(idOf(p))} /> },
          ]}
        />
      </section>
    </>
  );
}

function AddMember() {
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const results = useQuery({
    queryKey: ['admin', 'user-search', search],
    queryFn: () => api<{ items: Candidate[] }>('/users', { query: { search, limit: 5 } }),
    enabled: search.trim().length >= 3,
  });
  const assign = useAdminAction(({ userId, role }: { userId: string; role: 'owner' | 'site' }) =>
    role === 'owner' ? ['/roles/assign-delight-admin', { method: 'POST', body: { userId } }] : ['/site-admin/assign', { method: 'POST', body: { userId } }],
  );
  const add = async (userId: string, role: 'owner' | 'site') => {
    setError('');
    try {
      await assign.mutateAsync({ userId, role });
      setSearch('');
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  return (
    <section className="adm-card">
      <h2>Add someone</h2>
      <p className="adm-muted">They need an account first (they can sign up on the store). Search by email.</p>
      <SearchBox value={search} onChange={setSearch} placeholder="Email or name (3+ characters)" />
      {error && <p className="adm-error" role="alert">{error}</p>}
      <ul className="adm-list">
        {(results.data?.items ?? []).map((u) => (
          <li key={u.id} className="adm-row-between">
            <span>{u.name} · {u.email}</span>
            <span className="adm-actions adm-actions-left">
              <button type="button" className="adm-btn" onClick={() => void add(u.id, 'site')}>Make site admin</button>
              <button type="button" className="adm-btn adm-btn-danger" onClick={() => window.confirm(`Give ${u.name} full store-owner access?`) && void add(u.id, 'owner')}>Make store owner</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
