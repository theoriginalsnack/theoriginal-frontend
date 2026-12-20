import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import Was from '../../components/Was';
import { inr } from '../../lib/format';
import { mediaUrl } from '../../lib/env';
import { ActionButton, Badge, DataTable, Field, FormDialog, PageHeader, type FormValues } from '../kit';
import { useAdminAction } from '../data';

interface Variant {
  id: string; sku: string; name: string | null; isActive: boolean; isDefault: boolean; isRtAllowed: boolean;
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

// Product-page copy, stored in product metadata and rendered by the storefront (catalog.ts → Product).
const TEXT_FIELDS: { key: string; label: string; hint?: string; long?: boolean }[] = [
  { key: 'shortName', label: 'Short name', hint: 'Used on cards, menus and the cart, e.g. "W240 Medium".' },
  { key: 'hook', label: 'Hook line', hint: 'One line under the title, e.g. "The everyday one."' },
  { key: 'cardLine', label: 'Card line', hint: 'Short line on shop cards.' },
  { key: 'origin', label: 'Origin', hint: 'Shown next to the FSSAI badge, e.g. "Palasa origin". Leave empty to hide.' },
  { key: 'proteinPer100g', label: 'Protein per 100 gm', hint: 'From the pack label, e.g. 21. Used by the Pack Calculator; empty means the value in Settings → Nutrition facts.' },
  { key: 'whyHeading', label: '“Why” heading', hint: 'e.g. "Perfectly sized."' },
  { key: 'whyBody', label: '“Why” text', long: true },
  { key: 'slothLine', label: 'Sloth line', hint: 'Fun one-liner shown after “Best for”.' },
  { key: 'seoTitle', label: 'SEO title', hint: 'Browser tab / Google title.' },
  { key: 'seoDescription', label: 'SEO description', long: true },
  { key: 'imageAlt', label: 'Photo description (alt text)', hint: 'Describes photo 1 for screen readers and Google.' },
  { key: 'bestForSlide', label: 'Photo 4 description (alt text)' },
];

const MAX_PHOTOS = 8;
// ponytail: inline so this page doesn't need admin.css changes.
const FIELDSET = { border: '1px solid rgba(20, 33, 44, 0.12)', borderRadius: 12, padding: 16, margin: '16px 0', display: 'grid', gap: 12 } as const;

type Faq = { q: string; a: string };
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const detailsToLines = (v: unknown) =>
  Array.isArray(v) ? v.filter((d) => d && typeof d.label === 'string').map((d) => `${d.label}: ${d.value ?? ''}`).join('\n') : '';
const linesToDetails = (s: string) =>
  s.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(':');
    return i > 0 ? { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : { label: l, value: '' };
  });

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
  const [text, setText] = useState<Record<string, string>>(() => Object.fromEntries(TEXT_FIELDS.map((f) => [f.key, str(meta[f.key])])));
  const [bestFor, setBestFor] = useState(strList(meta.bestFor).join('\n'));
  const [details, setDetails] = useState(detailsToLines(meta.details));
  const [faqs, setFaqs] = useState<Faq[]>(() =>
    Array.isArray(meta.faqs) ? (meta.faqs as Faq[]).filter((f) => f && typeof f.q === 'string').map((f) => ({ q: f.q, a: str(f.a) })) : [],
  );
  const [situations, setSituations] = useState(strList(meta.situations).join('\n'));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const categories = reference.categories.flatMap((c) => [c, ...(c.children ?? [])]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    if (!name.trim() || !description.trim() || !categoryId || !brandId) return setStatus({ ok: false, text: 'Name, description, category and brand are required.' });
    // Keep any other metadata keys as they are; empty fields are removed so the storefront falls back cleanly.
    const metadata: Record<string, unknown> = { ...meta };
    for (const f of TEXT_FIELDS) {
      const v = text[f.key]?.trim();
      if (v) metadata[f.key] = v;
      else delete metadata[f.key];
    }
    metadata.bestFor = bestFor.split('\n').map((l) => l.trim()).filter(Boolean);
    metadata.details = linesToDetails(details);
    metadata.faqs = faqs.map((f) => ({ q: f.q.trim(), a: f.a.trim() })).filter((f) => f.q && f.a);
    metadata.situations = situations.split('\n').map((l) => l.trim()).filter(Boolean);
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
      </div>
      <Field label="Short description *" hint="Shown under the title on the product page."><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={5000} /></Field>
      <div className="adm-form-grid">
        {TEXT_FIELDS.map((f) => (
          <Field key={f.key} label={f.label} hint={f.hint}>
            {f.long ? (
              <textarea value={text[f.key]} onChange={(e) => setText((t) => ({ ...t, [f.key]: e.target.value }))} rows={3} />
            ) : (
              <input value={text[f.key]} onChange={(e) => setText((t) => ({ ...t, [f.key]: e.target.value }))} />
            )}
          </Field>
        ))}
      </div>
      <div className="adm-form-grid">
        <Field label="Best for" hint="One per line (3 works best)."><textarea value={bestFor} onChange={(e) => setBestFor(e.target.value)} rows={4} /></Field>
        <Field label="Details" hint="One per line, as  Label: value. Shown in the Details box on the product page.">
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={6}
            placeholder={'Ingredients: …\nAllergen: …\nStorage: …\nDates: …'}
          />
        </Field>
      </div>
      <Field label="Pack Calculator: when to eat it" hint="One per line, 2 to 4 words, e.g. Evening chai snack. Customers pick from these. If every product is empty, the first “Best for” line is used.">
        <textarea value={situations} onChange={(e) => setSituations(e.target.value)} rows={2} />
      </Field>
      <fieldset style={FIELDSET}>
        <legend>Questions (shown on the product page)</legend>
        {faqs.map((f, i) => (
          <div key={i} className="adm-section-draft">
            <Field label={`Question ${i + 1}`}><input value={f.q} onChange={(e) => setFaqs((all) => all.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} /></Field>
            <Field label="Answer"><textarea value={f.a} rows={2} onChange={(e) => setFaqs((all) => all.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} /></Field>
            <button type="button" className="adm-btn adm-btn-danger" onClick={() => setFaqs((all) => all.filter((_, j) => j !== i))}>Remove question</button>
          </div>
        ))}
        <button type="button" className="adm-btn" onClick={() => setFaqs((all) => [...all, { q: '', a: '' }])}>Add question</button>
      </fieldset>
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
          { header: 'Price', cell: (v) => <>{inr(selling(v))} <Was price={selling(v)} mrp={mrp(v)} /></>, className: 'adm-num' },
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
            isRtAllowed: editing.isRtAllowed,
          }}
          fields={[
            { name: 'mrp', label: 'Full price / MRP (₹)', type: 'number', required: true, step: '0.01', hint: 'The price before any discount.' },
            { name: 'price', label: 'Selling price (₹)', type: 'number', required: true, step: '0.01', hint: 'For a discount, type a lower price here. The shop crosses out the full price in red and shows the % off. No discount: same as the full price.' },
            { name: 'stock', label: 'Units in stock', type: 'number', hint: 'Sets the on-hand quantity (orders already placed stay reserved).' },
            { name: 'maxPurchaseQty', label: 'Max per order', type: 'number' },
            { name: 'isActive', label: 'Selling (visible in store)', type: 'checkbox' },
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
            { name: 'size', label: 'Size', required: true, hint: 'e.g. 350 gm, 500 gm, 1 kg' },
            { name: 'grade', label: 'Grade (only for grade-customisable products)', hint: 'e.g. W180' },
            { name: 'mrp', label: 'Full price / MRP (₹)', type: 'number', required: true, step: '0.01', hint: 'The price before any discount.' },
            { name: 'price', label: 'Selling price (₹)', type: 'number', required: true, step: '0.01', hint: 'For a discount, type a lower price here. The shop crosses out the full price in red and shows the % off. No discount: same as the full price.' },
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
  const photos = product.media.filter((m) => m.type === 'IMAGE');
  const room = MAX_PHOTOS - photos.length;
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ['admin'] });
    await qc.invalidateQueries({ queryKey: ['catalog'] });
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    if (files.length > room) return setError(room > 0 ? `You can add ${room} more photo${room === 1 ? '' : 's'} (${MAX_PHOTOS} max).` : `${MAX_PHOTOS} photos is the limit. Remove one first.`);
    setBusy(true);
    try {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append('files', f));
      form.append('type', 'IMAGE');
      await api(`/productmedia/product/${product.id}`, { method: 'POST', body: form });
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // New order = the photo ids in display order; positions are rewritten 0..n-1.
  const reorder = async (ids: string[]) => {
    setError('');
    setBusy(true);
    try {
      await api('/productmedia/reorder', { method: 'PUT', body: { items: ids.map((id, position) => ({ id, position })) } });
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const move = (from: number, to: number) => {
    const ids = photos.map((m) => m.id);
    const [id] = ids.splice(from, 1);
    ids.splice(to, 0, id);
    void reorder(ids);
  };

  return (
    <section className="adm-card">
      <div className="adm-row-between">
        <h2>Photos <span className="adm-muted">({photos.length}/{MAX_PHOTOS})</span></h2>
        <label className="adm-btn adm-btn-primary" aria-disabled={room <= 0} style={room <= 0 ? { opacity: 0.5, pointerEvents: 'none' } : undefined}>
          {busy ? 'Working…' : 'Upload photos'}
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => { void upload(e.target.files); e.target.value = ''; }} disabled={busy || room <= 0} />
        </label>
      </div>
      <p className="adm-muted">
        Up to {MAX_PHOTOS} photos, PNG, JPG or WEBP up to 5 MB each. Photo 1 shows on the product card; photo 2 shows when a shopper hovers.
      </p>
      {error && <p className="adm-error" role="alert">{error}</p>}
      <ul className="adm-media-grid">
        {photos.map((m, i) => (
          <li key={m.id}>
            <img loading="lazy" decoding="async" src={mediaUrl(m.url)} alt="" />
            <span className="adm-muted">Photo {i + 1}{i === 0 ? ' · card' : i === 1 ? ' · hover' : ''}</span>
            <div className="adm-actions adm-actions-left">
              {i > 0 && <button type="button" className="adm-btn" disabled={busy} onClick={() => move(i, 0)}>Make first</button>}
              {i > 0 && <button type="button" className="adm-btn" disabled={busy} onClick={() => move(i, i - 1)} aria-label={`Move photo ${i + 1} left`}>←</button>}
              {i < photos.length - 1 && <button type="button" className="adm-btn" disabled={busy} onClick={() => move(i, i + 1)} aria-label={`Move photo ${i + 1} right`}>→</button>}
              <ActionButton label="Remove" tone="danger" confirm="Remove this photo?" run={() => remove.mutateAsync(m.id)} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
