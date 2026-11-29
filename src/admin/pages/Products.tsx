import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { DataTable, PageHeader, SearchBox, StatusBadge } from '../kit';
import { useAdminList } from '../data';

interface ProductRow { id: string; name: string; slug: string; isDraft: boolean; isPublished: boolean; brand: { name: string } | null; categories: { name: string }[]; variantCount: number }

export default function Products() {
  const [search, setSearch] = useState('');
  const list = useAdminList<ProductRow>('/products/all-lite', { search: search || undefined, limit: 25 });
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
          { header: 'Product', cell: (p) => <Link to={`/admin/products/${p.id}`} className="adm-link">{p.name}</Link> },
          { header: 'Category', cell: (p) => p.categories.map((c) => c.name).join(', ') || '—' },
          { header: 'Pack sizes', cell: (p) => p.variantCount, className: 'adm-num' },
          { header: 'Status', cell: (p) => <StatusBadge status={p.isPublished ? 'ACTIVE' : 'DRAFT'} /> },
          { header: 'Store page', cell: (p) => (p.isPublished ? <a href={`/products/${p.slug}`} target="_blank" rel="noopener noreferrer" className="adm-link">View ↗</a> : '—') },
        ]}
      />
    </>
  );
}
