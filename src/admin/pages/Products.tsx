import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Was from '../../components/Was';
import { inr } from '../../lib/format';
import { mediaUrl } from '../../lib/env';
import { ActionButton, DataTable, PageHeader, SearchBox, StatusBadge } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface Pack { id: string; size: string; isActive: boolean; mrp: number; price: number; available: number }
interface ProductRow { id: string; name: string; slug: string; isPublished: boolean; image: string | null; categories: { name: string }[]; packs: Pack[] }

export default function Products() {
  const [search, setSearch] = useState('');
  const list = useAdminList<ProductRow>('/products/all-lite', { search: search || undefined, limit: 25 });
  const remove = useAdminAction((id: string) => [`/products/${id}`, { method: 'DELETE' }]);
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        title="Products"
        description="Everything in the catalog. Only published products appear in the store."
        actions={
          <>
            <SearchBox value={search} onChange={(v) => { setSearch(v); list.setPage(1); }} placeholder="Search products" />
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => navigate('/admin/products/new')}>New product</button>
          </>
        }
      />
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(p) => p.id}
        empty="No products match."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Photo', cell: (p) => (p.image ? <img loading="lazy" decoding="async" src={mediaUrl(p.image)} alt="" className="adm-logo adm-photo" /> : '—') },
          { header: 'Product', cell: (p) => <Link to={`/admin/products/${p.id}`} className="adm-link">{p.name}</Link> },
          { header: 'Category', cell: (p) => p.categories.map((c) => c.name).join(', ') || '—' },
          {
            header: 'Packs and prices',
            cell: (p) => (p.packs.length === 0 ? '—' : (
              <ul className="adm-packs">
                {p.packs.map((v) => (
                  <li key={v.id}>{v.size} <b>{inr(v.price)}</b> <Was price={v.price} mrp={v.mrp} /> <span className="adm-muted">{v.isActive ? `${v.available} in stock` : 'hidden'}</span></li>
                ))}
              </ul>
            )),
          },
          { header: 'Status', cell: (p) => <StatusBadge status={p.isPublished ? 'ACTIVE' : 'DRAFT'} /> },
          { header: 'Store page', cell: (p) => (p.isPublished ? <a href={`/products/${p.slug}`} target="_blank" rel="noopener noreferrer" className="adm-link">View</a> : '—') },
          {
            header: '',
            cell: (p) => (
              <div className="adm-actions adm-actions-left">
                <Link to={`/admin/products/${p.id}`} className="adm-btn">Edit</Link>
                <ActionButton label="Delete" tone="danger" confirm={`Delete ${p.name}? It leaves the shop and this list. Past orders keep their record.`} run={() => remove.mutateAsync(p.id)} />
              </div>
            ),
          },
        ]}
      />
    </>
  );
}
