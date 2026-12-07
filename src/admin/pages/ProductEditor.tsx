import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import { inr } from '../../lib/format';
import { mediaUrl } from '../../lib/env';
import { ActionButton, Badge, DataTable, Field, FormDialog, PageHeader, type FormValues } from '../kit';
import { useAdminAction } from '../data';

interface Variant {
  id: string; sku: string; name: string | null; isActive: boolean; isDefault: boolean; isCodAllowed: boolean; isRtAllowed: boolean;
  discountedPrice: string | null; maxPurchaseQty: number | null; metadata: { size?: string; grade?: string } | null;
  prices: { id: string; amount: string }[];
  inventory: { id: string; available: number; backorderAllowed: boolean }[];
}
interface ProductDetail {
  id: string; name: string; slug: string; description: string | null; isActive: boolean; isPublished?: boolean; brandId: string | null;
  metadata: Record<string, unknown> | null;
  categories: { id: string; name: string }[];
  media: { id: string; url: string; type: string }[];
  sections: { title: string; content: { subtitle?: string; body?: string } | null; position: number }[];
  variants: Variant[];
}
interface Option { id: string; name: string }
interface Reference { categories: (Option & { children?: Option[] })[]; brands: Option[]; units: (Option & { symbol: string })[]; priceTypes: Option[]; attributes: (Option & { id: string })[] }

const META_FIELDS: [string, string][] = [
  ['shortName', 'Short name (page titles)'],
  ['tagline', 'Tagline'],
  ['grade', 'Grade line (e.g. "Grade W180 · Jumbo King")'],
  ['badge', 'Badge (e.g. "Popular")'],
  ['origin', 'Origin'],
  ['fssai', 'FSSAI licence no.'],
];

const toLines = (o: unknown) => (o && typeof o === 'object' ? Object.entries(o as Record<string, string>).map(([k, v]) => `${k}: ${v}`).join('\n') : '');
const fromLines = (s: string) =>
  Object.fromEntries(
    s.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const i = l.indexOf(':');
      return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : [l, ''];
    }),
  );

function useReference() {
  return useQuery({
    queryKey: ['admin', 'reference'],
    queryFn: async (): Promise<Reference> => {
      const [categories, brands, units, priceTypes, attributes] = await Promise.all([
        api<Reference['categories']>('/masterdata/categories'),
        api<Option[]>('/brands'),
        api<Reference['units']>('/masterdata/units'),
        api<Option[]>('/masterdata/price-types'),
        api<Option[]>('/attributes'),
      ]);
      return { categories, brands, units, priceTypes, attributes };
    },
    staleTime: 5 * 60_000,
  });
}

export default function ProductEditor() {
  const { productId } = useParams();
  const isNew = productId === 'new';
  const product = useQuery({
    queryKey: ['admin', 'product', productId],
    queryFn: () => api<ProductDetail>(`/products/${productId}`),
    enabled: !isNew,
  });
  const ref = useReference();

  if (!isNew && product.isPending) return <p className="adm-muted">Loading product…</p>;
  if (product.error) return <p className="adm-error">{errorMessage(product.error)}</p>;
  if (!ref.data) return <p className="adm-muted">Loading…</p>;

  return (
    <>
      <PageHeader
        title={isNew ? 'New product' : product.data!.name}
        description={isNew ? 'Create the product, then add pack sizes and photos.' : undefined}
        actions={<Link to="/admin/products" className="adm-btn">← All products</Link>}
      />
      <DetailsForm product={isNew ? undefined : product.data} reference={ref.data} />
      {!isNew && product.data && (
        <>
          <VariantsSection product={product.data} reference={ref.data} />
          <MediaSection product={product.data} />
          <SectionsEditor key={JSON.stringify(product.data.sections)} product={product.data} />
        </>
      )}
    </>
  );
}

function DetailsForm({ product, reference }: { product?: ProductDetail; reference: Reference }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const meta = product?.metadata ?? {};
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [categoryId, setCategoryId] = useState(product?.categories[0]?.id ?? '');
  const [brandId, setBrandId] = useState(product?.brandId ?? reference.brands[0]?.id ?? '');
  const [metaValues, setMetaValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(META_FIELDS.map(([k]) => [k, typeof meta[k] === 'string' ? (meta[k] as string) : ''])),
  );
  const [fullStory, setFullStory] = useState(typeof meta.fullStory === 'string' ? meta.fullStory : '');
  const [specs, setSpecs] = useState(toLines(meta.specs));
  const [nutrition, setNutrition] = useState(toLines(meta.nutritionPer100g));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const categories = reference.categories.flatMap((c) => [c, ...(c.children ?? [])]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    if (!name.trim() || !description.trim() || !categoryId || !brandId) return setStatus({ ok: false, text: 'Name, description, category and brand are required.' });
    const metadata = {
      ...meta,
      ...Object.fromEntries(Object.entries(metaValues).filter(([, v]) => v.trim())),
      fullStory: fullStory.trim() || undefined,
      specs: fromLines(specs),
      nutritionPer100g: nutrition.trim() ? fromLines(nutrition) : undefined,
    };
    const body = { name: name.trim(), description: description.trim(), categoryIds: [categoryId], brandId, metadata };
    setBusy(true);
    try {
      if (product) {
        await api(`/products/${product.id}`, { method: 'PUT', body });
        await qc.invalidateQueries({ queryKey: ['admin'] });
        await qc.invalidateQueries({ queryKey: ['catalog'] });
        setStatus({ ok: true, text: 'Saved.' });
      } else {
        const created = await api<{ id: string }>('/products', { method: 'POST', body });
        await qc.invalidateQueries({ queryKey: ['admin'] });
        navigate(`/admin/products/${created.id}`, { replace: true });
      }
    } catch (err) {
      setStatus({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="adm-card adm-form" onSubmit={submit} noValidate>
      <div className="adm-row-between">
        <h2>Details</h2>
        {product && <PublishToggle product={product} />}
      </div>
      <div className="adm-form-grid">
        <Field label="Name *"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={255} /></Field>
        <Field label="Category *">
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Brand *">
          <select value={brandId} onChange={(e) => setBrandId(e.target.value)}>
            <option value="">Choose…</option>
            {reference.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        {META_FIELDS.map(([k, label]) => (
          <Field key={k} label={label}><input value={metaValues[k]} onChange={(e) => setMetaValues((m) => ({ ...m, [k]: e.target.value }))} /></Field>
        ))}
      </div>
      <Field label="Short description *"><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={5000} /></Field>
      <Field label="Full story"><textarea value={fullStory} onChange={(e) => setFullStory(e.target.value)} rows={4} /></Field>
      <div className="adm-form-grid">
        <Field label="Specifications" hint="One per line, as  label: value"><textarea value={specs} onChange={(e) => setSpecs(e.target.value)} rows={5} /></Field>
        <Field label="Nutrition per 100 g" hint="One per line, as  nutrient: value. Leave empty if not lab-verified."><textarea value={nutrition} onChange={(e) => setNutrition(e.target.value)} rows={5} /></Field>
      </div>
      {status && <p className={status.ok ? 'adm-success' : 'adm-error'} role="status">{status.text}</p>}
      <div className="adm-actions"><button type="submit" className="adm-btn adm-btn-primary" disabled={busy}>{busy ? 'Saving…' : product ? 'Save details' : 'Create product'}</button></div>
    </form>
  );
}

function PublishToggle({ product }: { product: ProductDetail }) {
  const toggle = useAdminAction((publish: boolean) => [`/products/${product.id}/${publish ? 'publish' : 'unpublish'}`, { method: 'POST' }]);
  return product.isPublished ? (
    <div className="adm-actions adm-actions-left"><Badge tone="good">Live in store</Badge><ActionButton label="Unpublish" confirm="Hide this product from the store?" run={() => toggle.mutateAsync(false)} /></div>
  ) : (
    <div className="adm-actions adm-actions-left"><Badge>Draft</Badge><ActionButton label="Publish" tone="primary" run={() => toggle.mutateAsync(true)} /></div>
  );
}

function VariantsSection({ product, reference }: { product: ProductDetail; reference: Reference }) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Variant | null>(null);
  const qc = useQueryClient();
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ['admin'] });
    await qc.invalidateQueries({ queryKey: ['catalog'] });
  };
  const remove = useAdminAction((id: string) => [`/variants/${id}`, { method: 'DELETE' }]);
  const setDefault = useAdminAction((variantId: string) => [`/products/${product.id}/default-variant`, { method: 'PATCH', body: { variantId } }]);

  const label = (v: Variant) => [v.metadata?.grade, v.metadata?.size ?? v.name].filter(Boolean).join(' · ') || v.sku;
  const mrp = (v: Variant) => Number(v.prices[0]?.amount ?? 0);
  const selling = (v: Variant) => (v.discountedPrice ? Number(v.discountedPrice) : mrp(v));

  const saveVariant = async (v: Variant, values: FormValues) => {
    const newMrp = Number(values.mrp);
    const newPrice = Number(values.price);
    if (!(newMrp > 0) || !(newPrice > 0) || newPrice > newMrp) throw new Error('Selling price must be above zero and not more than the MRP.');
    if (v.prices[0] && newMrp !== mrp(v)) await api(`/variants/price/${v.prices[0].id}`, { method: 'PUT', body: { amount: newMrp } });
    await api(`/variants/${v.id}`, {
      method: 'PUT',
      body: {
        discountedPrice: newPrice < newMrp ? newPrice : null,
        isActive: Boolean(values.isActive),
        isCodAllowed: Boolean(values.isCodAllowed),
        isRtAllowed: Boolean(values.isRtAllowed),
        maxPurchaseQty: values.maxPurchaseQty === undefined ? null : Number(values.maxPurchaseQty),
      },
    });
    if (v.inventory[0] && values.stock !== undefined) await api(`/variants/inventory/${v.inventory[0].id}`, { method: 'PUT', body: { quantity: Number(values.stock) } });
    await refresh();
  };

  const createVariant = async (values: FormValues) => {
    const size = String(values.size ?? '').trim();
    const grade = String(values.grade ?? '').trim();
    const newMrp = Number(values.mrp);
    const newPrice = Number(values.price);
    if (!size || !(newMrp > 0) || !(newPrice > 0) || newPrice > newMrp) throw new Error('Size, MRP and a selling price not above the MRP are required.');
    if (!(values.photo instanceof File)) throw new Error('Add a photo of this pack.');
    const grams = /^(\d+(?:\.\d+)?)\s*(kg|gms?|g)\b/i.exec(size);
    const gram = reference.units.find((u) => u.symbol === 'g') ?? reference.units[0];
    const mrpType = reference.priceTypes.find((p) => p.name === 'MRP') ?? reference.priceTypes[0];
    const currencies = await api<{ id: string; code: string }[]>('/masterdata/currencies');
    let attribute = reference.attributes.find((a) => a.name.toLowerCase() === 'pack size');
    if (!attribute) attribute = await api<{ id: string; name: string }>('/attributes', { method: 'POST', body: { name: 'Pack size', description: 'Pack size shown on the storefront' } });
    const currencyId = (currencies.find((c) => c.code === 'INR') ?? currencies[0])?.id;
    if (!currencyId || !mrpType || !gram) throw new Error('Reference data is missing. Run the backend setup first.');
    const form = new FormData();
    form.append(
      'payload',
      JSON.stringify({
        productId: product.id,
        sku: [product.slug, product.slug.includes(grade.toLowerCase()) ? '' : grade, size.split(' ')[0]].filter(Boolean).join('-').toUpperCase(),
        name: [grade, size].filter(Boolean).join(' · '),
        unitId: gram.id,
        quantityValue: grams ? Number(grams[1]) * (grams[2].toLowerCase() === 'kg' ? 1000 : 1) : 1,
        maxPurchaseQty: 20,
        minPurchaseQty: 1,
        isActive: true,
        discountedPrice: newPrice < newMrp ? newPrice : null,
        metadata: { size, ...(grade ? { grade } : {}) },
        attributes: [{ attributeId: attribute.id, value: [grade, size].filter(Boolean).join(' ') }],
        prices: [{ priceTypeId: mrpType.id, currencyId, amount: newMrp }],
        inventory: { quantity: Number(values.stock ?? 0) },
      }),
    );
    form.append('files', values.photo);
    await api('/variants', { method: 'POST', body: form });
    await refresh();
  };

  return (
    <section className="adm-card">
      <div className="adm-row-between">
        <h2>Pack sizes, prices & stock</h2>
        <button type="button" className="adm-btn adm-btn-primary" onClick={() => setAdding(true)}>Add pack size</button>
      </div>
      <DataTable
        rows={product.variants}
        rowKey={(v) => v.id}
        empty="No pack sizes yet. Add one to start selling."
        columns={[
          { header: 'Pack', cell: (v) => <>{label(v)} {v.isDefault && <Badge tone="info">default</Badge>}</> },
          { header: 'SKU', cell: (v) => <code className="adm-code">{v.sku}</code> },
          { header: 'MRP', cell: (v) => inr(mrp(v)), className: 'adm-num' },
          { header: 'Price', cell: (v) => inr(selling(v)), className: 'adm-num' },
          { header: 'In stock', cell: (v) => v.inventory[0]?.available ?? 0, className: 'adm-num' },
          { header: 'Status', cell: (v) => (v.isActive ? <Badge tone="good">selling</Badge> : <Badge>hidden</Badge>) },
          {
            header: 'Actions',
            cell: (v) => (
              <div className="adm-actions adm-actions-left">
                <button type="button" className="adm-btn" onClick={() => setEditing(v)}>Edit</button>
                {!v.isDefault && <ActionButton label="Make default" run={() => setDefault.mutateAsync(v.id)} />}
                <ActionButton label="Delete" tone="danger" confirm={`Delete pack ${label(v)}? Past orders keep their record.`} run={() => remove.mutateAsync(v.id)} />
              </div>
            ),
          },
        ]}
      />
      {editing && (
        <FormDialog
          title={`Edit ${label(editing)}`}
          initial={{
            mrp: mrp(editing),
            price: selling(editing),
            stock: editing.inventory[0]?.available ?? 0,
            maxPurchaseQty: editing.maxPurchaseQty ?? undefined,
            isActive: editing.isActive,
            isCodAllowed: editing.isCodAllowed,
            isRtAllowed: editing.isRtAllowed,
          }}
          fields={[
            { name: 'mrp', label: 'MRP (₹)', type: 'number', required: true, step: '0.01' },
            { name: 'price', label: 'Selling price (₹)', type: 'number', required: true, step: '0.01' },
            { name: 'stock', label: 'Units in stock', type: 'number', hint: 'Sets the on-hand quantity (orders already placed stay reserved).' },
            { name: 'maxPurchaseQty', label: 'Max per order', type: 'number' },
            { name: 'isActive', label: 'Selling (visible in store)', type: 'checkbox' },
            { name: 'isCodAllowed', label: 'Cash on delivery allowed', type: 'checkbox' },
            { name: 'isRtAllowed', label: 'Returns allowed', type: 'checkbox' },
          ]}
          onSubmit={(values) => saveVariant(editing, values)}
          onClose={() => setEditing(null)}
        />
      )}
      {adding && (
        <FormDialog
          title="Add pack size"
          fields={[
            { name: 'size', label: 'Size', required: true, hint: 'e.g. 250g, 500g, 1kg' },
            { name: 'grade', label: 'Grade (only for grade-customisable products)', hint: 'e.g. W180' },
            { name: 'mrp', label: 'MRP (₹)', type: 'number', required: true, step: '0.01' },
            { name: 'price', label: 'Selling price (₹)', type: 'number', required: true, step: '0.01' },
            { name: 'stock', label: 'Opening stock', type: 'number', required: true },
            { name: 'photo', label: 'Pack photo *', type: 'file', accept: 'image/png,image/jpeg,image/webp', hint: 'PNG, JPG or WEBP up to 5 MB' },
          ]}
          initial={{ stock: 100 }}
          submitLabel="Add"
          onSubmit={createVariant}
          onClose={() => setAdding(false)}
        />
      )}
    </section>
  );
}

function MediaSection({ product }: { product: ProductDetail }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const qc = useQueryClient();
  const remove = useAdminAction((id: string) => [`/productmedia/${id}`, { method: 'DELETE' }]);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    setBusy(true);
    try {
      const form = new FormData();
      Array.from(files).slice(0, 10).forEach((f) => form.append('files', f));
      form.append('type', 'IMAGE');
      await api(`/productmedia/product/${product.id}`, { method: 'POST', body: form });
      await qc.invalidateQueries({ queryKey: ['admin'] });
      await qc.invalidateQueries({ queryKey: ['catalog'] });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="adm-card">
      <div className="adm-row-between">
        <h2>Photos</h2>
        <label className="adm-btn adm-btn-primary">
          {busy ? 'Uploading…' : 'Upload photos'}
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => void upload(e.target.files)} disabled={busy} />
        </label>
      </div>
      <p className="adm-muted">PNG, JPG or WEBP up to 5 MB. The first photo is the main product image.</p>
      {error && <p className="adm-error" role="alert">{error}</p>}
      <ul className="adm-media-grid">
        {product.media.filter((m) => m.type === 'IMAGE').map((m) => (
          <li key={m.id}>
            <img loading="lazy" decoding="async" src={mediaUrl(m.url)} alt="" />
            <ActionButton label="Remove" tone="danger" confirm="Remove this photo?" run={() => remove.mutateAsync(m.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

type SectionDraft = { title: string; subtitle: string; body: string };

function SectionsEditor({ product }: { product: ProductDetail }) {
  const qc = useQueryClient();
  // Starts from the saved blocks; the parent remounts this editor when they change.
  const [sections, setSections] = useState<SectionDraft[]>(() =>
    [...product.sections].sort((a, b) => a.position - b.position).map((s) => ({ title: s.title, subtitle: s.content?.subtitle ?? '', body: s.content?.body ?? '' })),
  );
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const update = (i: number, k: keyof SectionDraft, v: string) => setSections((s) => s.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const save = async () => {
    setStatus(null);
    try {
      await api(`/products/${product.id}`, {
        method: 'PUT',
        body: {
          sections: sections
            .filter((s) => s.title.trim())
            .map((s, position) => ({ title: s.title.trim(), content: { subtitle: s.subtitle.trim(), body: s.body.trim() }, position, isVisible: true })),
        },
      });
      await qc.invalidateQueries({ queryKey: ['admin'] });
      await qc.invalidateQueries({ queryKey: ['catalog'] });
      setStatus({ ok: true, text: 'Story blocks saved.' });
    } catch (err) {
      setStatus({ ok: false, text: errorMessage(err) });
    }
  };

  return (
    <section className="adm-card adm-form">
      <div className="adm-row-between">
        <h2>Story blocks</h2>
        <button type="button" className="adm-btn" onClick={() => setSections((s) => [...s, { title: '', subtitle: '', body: '' }])}>Add block</button>
      </div>
      <p className="adm-muted">Shown on the product page under “From Palasa red soils to your table”.</p>
      {sections.map((s, i) => (
        <div key={i} className="adm-section-draft">
          <div className="adm-form-grid">
            <Field label="Title"><input value={s.title} onChange={(e) => update(i, 'title', e.target.value)} /></Field>
            <Field label="Subtitle"><input value={s.subtitle} onChange={(e) => update(i, 'subtitle', e.target.value)} /></Field>
          </div>
          <Field label="Text"><textarea value={s.body} onChange={(e) => update(i, 'body', e.target.value)} rows={3} /></Field>
          <button type="button" className="adm-btn adm-btn-danger" onClick={() => setSections((all) => all.filter((_, j) => j !== i))}>Remove block</button>
        </div>
      ))}
      {status && <p className={status.ok ? 'adm-success' : 'adm-error'} role="status">{status.text}</p>}
      <div className="adm-actions"><button type="button" className="adm-btn adm-btn-primary" onClick={save}>Save story blocks</button></div>
    </section>
  );
}
