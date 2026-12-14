import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { mediaUrl } from '../../lib/env';
import { ActionButton, DataTable, FormDialog, PageHeader, type FormFieldSpec } from '../kit';
import { useAdminAction } from '../data';

type Tab = 'categories' | 'brands' | 'units' | 'priceTypes' | 'attributes';
const TABS: { id: Tab; label: string }[] = [
  { id: 'categories', label: 'Categories' },
  { id: 'brands', label: 'Brands' },
  { id: 'attributes', label: 'Attributes' },
  { id: 'units', label: 'Units' },
  { id: 'priceTypes', label: 'Price types' },
];

export default function CatalogSetup() {
  const [tab, setTab] = useState<Tab>('categories');
  return (
    <>
      <PageHeader title="Brands & categories" description="Reference data used when creating products." />
      <div className="adm-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`adm-tab ${tab === t.id ? 'is-active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {tab === 'categories' && <Categories />}
      {tab === 'brands' && <Brands />}
      {tab === 'attributes' && <Attributes />}
      {tab === 'units' && <SimpleList path="/masterdata/units" title="unit" fields={[{ name: 'name', label: 'Name', required: true }, { name: 'symbol', label: 'Symbol', required: true }, { name: 'type', label: 'Type', type: 'select', required: true, options: ['WEIGHT', 'VOLUME', 'COUNT', 'LENGTH'].map((v) => ({ value: v, label: v.toLowerCase() })) }]} describe={(u) => `${u.name} (${u.symbol})`} />}
      {tab === 'priceTypes' && <SimpleList path="/masterdata/price-types" title="price type" fields={[{ name: 'name', label: 'Name', required: true }]} describe={(p) => p.name} />}
    </>
  );
}

interface Named { id: string; name: string; symbol?: string; description?: string | null }

function SimpleList({ path, title, fields, describe }: { path: string; title: string; fields: FormFieldSpec[]; describe: (row: Named) => string }) {
  const list = useQuery({ queryKey: ['admin', path], queryFn: () => api<Named[]>(path) });
  const [editing, setEditing] = useState<Named | 'new' | null>(null);
  const save = useAdminAction(({ id, body }: { id?: string; body: object }) => (id ? [`${path}/${id}`, { method: 'PUT', body }] : [path, { method: 'POST', body }]));
  const remove = useAdminAction((id: string) => [`${path}/${id}`, { method: 'DELETE' }]);
  return (
    <section className="adm-card">
      <div className="adm-row-between"><h2>{title[0].toUpperCase() + title.slice(1)}s</h2><button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing('new')}>Add {title}</button></div>
      <DataTable
        rows={list.data ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(r) => r.id}
        columns={[
          { header: 'Name', cell: describe },
          { header: '', cell: (r) => <div className="adm-actions adm-actions-left"><button type="button" className="adm-btn" onClick={() => setEditing(r)}>Edit</button><ActionButton label="Delete" tone="danger" confirm={`Delete ${describe(r)}?`} run={() => remove.mutateAsync(r.id)} /></div> },
        ]}
      />
      {editing && (
        <FormDialog title={editing === 'new' ? `New ${title}` : `Edit ${describe(editing)}`} fields={fields} initial={editing === 'new' ? {} : editing} onClose={() => setEditing(null)} onSubmit={(body) => save.mutateAsync({ id: editing === 'new' ? undefined : editing.id, body })} />
      )}
    </section>
  );
}

interface Category { id: string; name: string; parentId: string | null; children: Category[] }

function Categories() {
  const list = useQuery({ queryKey: ['admin', '/masterdata/categories'], queryFn: () => api<Category[]>('/masterdata/categories') });
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const save = useAdminAction(({ id, body }: { id?: string; body: object }) => (id ? [`/masterdata/categories/${id}`, { method: 'PUT', body }] : ['/masterdata/categories', { method: 'POST', body }]));
  const remove = useAdminAction((id: string) => [`/masterdata/categories/${id}`, { method: 'DELETE' }]);
  const flat = (list.data ?? []).flatMap((c) => [c, ...c.children.map((ch) => ({ ...ch, name: `${c.name} › ${ch.name}` }))]);
  return (
    <section className="adm-card">
      <div className="adm-row-between"><h2>Categories</h2><button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing('new')}>Add category</button></div>
      <p className="adm-muted">The storefront's shop tabs use these names (e.g. Cashews, Flavours &amp; Mixes, Gifting).</p>
      <DataTable
        rows={flat}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(r) => r.id}
        columns={[
          { header: 'Name', cell: (r) => r.name },
          { header: '', cell: (r) => <div className="adm-actions adm-actions-left"><button type="button" className="adm-btn" onClick={() => setEditing(r)}>Edit</button><ActionButton label="Delete" tone="danger" confirm={`Delete ${r.name}?`} run={() => remove.mutateAsync(r.id)} /></div> },
        ]}
      />
      {editing && (
        <FormDialog
          title={editing === 'new' ? 'New category' : 'Edit category'}
          initial={editing === 'new' ? {} : { name: editing.name.split(' › ').pop(), parentId: editing.parentId ?? '' }}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'parentId', label: 'Parent category (optional)', type: 'select', options: (list.data ?? []).filter((c) => editing === 'new' || c.id !== editing.id).map((c) => ({ value: c.id, label: c.name })) },
          ]}
          onClose={() => setEditing(null)}
          onSubmit={(v) => save.mutateAsync({ id: editing === 'new' ? undefined : editing.id, body: { name: v.name, parentId: v.parentId ?? null } })}
        />
      )}
    </section>
  );
}

interface Brand { id: string; name: string; description: string | null; logoUrl: string | null }

function Brands() {
  const list = useQuery({ queryKey: ['admin', '/brands'], queryFn: () => api<Brand[]>('/brands') });
  const [editing, setEditing] = useState<Brand | 'new' | null>(null);
  const save = useAdminAction(({ id, form }: { id?: string; form: FormData }) => (id ? [`/brands/${id}`, { method: 'PUT', body: form }] : ['/brands', { method: 'POST', body: form }]));
  const remove = useAdminAction((id: string) => [`/brands/${id}`, { method: 'DELETE' }]);
  return (
    <section className="adm-card">
      <div className="adm-row-between"><h2>Brands</h2><button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing('new')}>Add brand</button></div>
      <DataTable
        rows={list.data ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(r) => r.id}
        columns={[
          { header: 'Logo', cell: (b) => (b.logoUrl ? <img loading="lazy" decoding="async" src={mediaUrl(b.logoUrl)} alt="" className="adm-logo" /> : '—') },
          { header: 'Name', cell: (b) => b.name },
          { header: 'Description', cell: (b) => b.description ?? '—' },
          { header: '', cell: (b) => <div className="adm-actions adm-actions-left"><button type="button" className="adm-btn" onClick={() => setEditing(b)}>Edit</button><ActionButton label="Delete" tone="danger" confirm={`Delete ${b.name}?`} run={() => remove.mutateAsync(b.id)} /></div> },
        ]}
      />
      {editing && (
        <FormDialog
          title={editing === 'new' ? 'New brand' : `Edit ${editing.name}`}
          initial={editing === 'new' ? {} : editing}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'logo', label: 'Logo', type: 'file', accept: 'image/png,image/jpeg,image/webp', hint: 'PNG, JPG or WEBP up to 5 MB' },
          ]}
          onClose={() => setEditing(null)}
          onSubmit={(v) => {
            const form = new FormData();
            form.append('name', String(v.name));
            if (v.description) form.append('description', String(v.description));
            if (v.logo instanceof File) form.append('logo', v.logo);
            return save.mutateAsync({ id: editing === 'new' ? undefined : editing.id, form });
          }}
        />
      )}
    </section>
  );
}

interface Attribute { id: string; name: string; description: string | null; values?: { id: string; value: string }[] }

function Attributes() {
  const list = useQuery({ queryKey: ['admin', '/attributes'], queryFn: () => api<Attribute[]>('/attributes') });
  const [editing, setEditing] = useState<Attribute | 'new' | null>(null);
  const save = useAdminAction(({ id, body }: { id?: string; body: object }) => (id ? [`/attributes/${id}`, { method: 'PUT', body }] : ['/attributes', { method: 'POST', body }]));
  const remove = useAdminAction((id: string) => [`/attributes/${id}`, { method: 'DELETE' }]);
  return (
    <section className="adm-card">
      <div className="adm-row-between"><h2>Attributes</h2><button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing('new')}>Add attribute</button></div>
      <p className="adm-muted">Variant properties such as “Pack size”. Created automatically when you add a pack size.</p>
      <DataTable
        rows={list.data ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(r) => r.id}
        empty="No attributes yet."
        columns={[
          { header: 'Name', cell: (a) => a.name },
          { header: 'Values', cell: (a) => a.values?.map((v) => v.value).join(', ') || '—' },
          { header: '', cell: (a) => <div className="adm-actions adm-actions-left"><button type="button" className="adm-btn" onClick={() => setEditing(a)}>Edit</button><ActionButton label="Delete" tone="danger" confirm={`Delete ${a.name}?`} run={() => remove.mutateAsync(a.id)} /></div> },
        ]}
      />
      {editing && (
        <FormDialog title={editing === 'new' ? 'New attribute' : `Edit ${editing.name}`} initial={editing === 'new' ? {} : editing} fields={[{ name: 'name', label: 'Name', required: true }, { name: 'description', label: 'Description' }]} onClose={() => setEditing(null)} onSubmit={(body) => save.mutateAsync({ id: editing === 'new' ? undefined : editing.id, body })} />
      )}
    </section>
  );
}
