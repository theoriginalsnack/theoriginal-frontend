import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useCatalog, type Product } from '../data/catalog';
import { soldByWeight } from '../data/boxProducts';
import { useShop } from '../context/ShopContext';
import { amountIn, factsFor, gramsOf, plan, proteinOf, splitPacks } from '../lib/packPlan';
import { applyToBox } from '../lib/toBox';
import { useStoreSettings, taxNote } from '../data/storeSettings';
import Was from './Was';
import { inr } from '../lib/format';
import '../styles/pack-calculator.css';

const MAX_PEOPLE = 10;
const DAYS = [{ v: 15, label: '15 days' }, { v: 30, label: '1 month' }, { v: 60, label: '2 months' }];
const gmText = (n: number) => (n >= 1000 ? `${n / 1000} kg` : `${n} gm`);

/** "When to eat it" choices and the cashew behind each, all from Admin → Products. */
function situationsOf(products: Product[]) {
  const items = soldByWeight(products);
  const written = items.some((p) => p.situations.length > 0);
  const all = items.flatMap((p) => (written ? p.situations : [p.bestFor[0] ?? p.shortName]).map((label) => ({ v: label, label, product: p })));
  return all.filter((s, i) => all.findIndex((x) => x.v === s.v) === i);
}

function Pick<T extends string | number>({ id, title, value, options, onChange, wrap = false }: { wrap?: boolean; id: string; title: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className={`pk-q pk-q-wide${wrap ? ' pk-q-chips' : ''}`}>
      <h3 id={id}>{title}</h3>
      <div className="pk-pick" role="group" aria-labelledby={id}>
        {options.map((o) => (
          <button key={String(o.v)} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

/**
 * The pack calculator. On its own page it asks for the occasion and picks the cashew;
 * with `only` (a product page) it plans packs of that cashew and opens the bag there.
 */
/** `embedded`: on a page that already has its h1 (the homepage), so the title is an h2. */
export default function PackPlanner({ only, embedded }: { only?: Product; embedded?: boolean }) {
  const { products, isLoading } = useCatalog();
  const { addToCart, openCartDrawer } = useShop();
  const settings = useStoreSettings();
  const navigate = useNavigate();
  const [people, setPeople] = useState(4);
  const [days, setDays] = useState(30);
  const [picked, setPicked] = useState('');
  const [adding, setAdding] = useState(false);

  const situations = useMemo(() => situationsOf(products), [products]);
  const situation = situations.find((s) => s.v === picked) ?? situations[0];
  const product = only ?? situation?.product;
  const byWeight = product?.options.filter((o) => gramsOf(o.size)) ?? [];
  const onSale = byWeight.some((o) => o.inStock) ? byWeight.filter((o) => o.inStock) : byWeight;
  const sizes = onSale.map((o) => gramsOf(o.size)!);
  // Label facts and the daily handful come from Admin → Settings.
  const { dailyGm } = settings.nutrition;
  const facts = factsFor(settings.nutrition.facts, product?.protein ?? '');
  const protein = proteinOf(facts);
  const { totalGm, packs } = plan(people, dailyGm, days, sizes);
  const packCount = packs.big + packs.small;
  const lines = splitPacks(packs, [product?.id ?? '']).map((l) => ({
    ...l,
    option: onSale.find((o) => gramsOf(o.size) === l.gm),
  }));
  const available = lines.length > 0 && lines.every((l) => l.option?.inStock);
  const priced = lines.flatMap((l) => (l.option ? [{ quantity: l.qty, price: l.option.price, mrp: l.option.mrp, grams: l.gm }] : []));
  const cost = priced.reduce((n, l) => n + l.price * l.quantity, 0);
  const before = priced.reduce((n, l) => n + l.mrp * l.quantity, 0);
  const boxed = applyToBox(priced);
  const saved = boxed.boxDiscount;

  const addAll = async () => {
    setAdding(true);
    try {
      for (const l of lines) {
        if (!l.option || !(await addToCart(l.option.variantId, l.qty, false))) return;
      }
      if (only) openCartDrawer();
      else navigate('/cart');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className={only ? 'pk pk-in' : 'pk'}>
      <div>
        {only ? (
          <h2 className="pk-title">How many packs does your home need?</h2>
        ) : embedded ? (
          <h2 className="pk-title">How much cashew does your home need?</h2>
        ) : (
          <h1 className="pk-title">How much cashew does your home need?</h1>
        )}
        <div className="pk-q">
          <h3 id="pk-people">How many people?</h3>
          <div className="pk-people" role="group" aria-labelledby="pk-people">
            <button type="button" aria-label="Fewer people" disabled={people <= 1} onClick={() => setPeople(people - 1)}>−</button>
            <output aria-live="polite">{people}</output>
            <button type="button" aria-label="More people" disabled={people >= MAX_PEOPLE} onClick={() => setPeople(people + 1)}>+</button>
          </div>
        </div>
        <Pick id="pk-days" title="For how long?" value={days} options={DAYS} onChange={setDays} />
        {!only && situation && (
          <Pick id="pk-when" title="What’s the occasion?" wrap value={situation.v} options={situations} onChange={setPicked} />
        )}
      </div>

      <div>
        <section className="pk-answer" aria-label="Your plan">
          <div aria-live="polite">
            <h3>You need</h3>
            <p className="pk-total"><span key={totalGm} className="pk-bump">{gmText(totalGm)}</span></p>
            <p className="pk-packs">
              {product && <><b>{product.shortName}</b><br /></>}
              {lines.map((l, i) => <span key={l.gm}>{i > 0 && '+ '}{l.qty} × {gmText(l.gm)} </span>)}
            </p>
          </div>
          <div className="pk-photo">
            {product && <img key={product.id} src={product.image} alt={product.imageAlt} width={800} height={800} />}
          </div>

          {protein && packCount > 0 && (
            <div className="pk-protein" role="group" aria-label="Protein you will get">
              <p><b>{amountIn(protein, dailyGm)}</b> protein a day for each person</p>
              <p><b>{amountIn(protein, packs.gm)}</b> protein in your {packCount} pack{packCount === 1 ? '' : 's'}</p>
            </div>
          )}
          {packCount > 0 && (
            <details className="pk-facts">
              <summary>Nutrition facts for this plan</summary>
              <table>
                <thead><tr><th scope="col">Nutrient</th><th scope="col">Each person, a day <span>({dailyGm} gm)</span></th><th scope="col">In your {packCount} pack{packCount === 1 ? '' : 's'} <span>({gmText(packs.gm)})</span></th></tr></thead>
                <tbody>
                  {facts.map((f) => <tr key={f.name}><th scope="row">{f.name}</th><td>{amountIn(f, dailyGm)}</td><td>{amountIn(f, packs.gm)}</td></tr>)}
                </tbody>
              </table>
            </details>
          )}

          <div className="pk-buy">
            {product ? (
              <>
                <p className="pk-price">
                  <b>{inr(Math.round(cost - saved))}</b>
                  {before > cost && <Was price={cost - saved} mrp={before} />}
                  <span>{taxNote(settings)}{saved > 0 && `, ${Math.round(boxed.rate * 100)}% TO Box saving included`}</span>
                </p>
                <button type="button" className="pk-btn" disabled={adding || !available} onClick={addAll}>
                  {adding ? 'Adding…' : available ? 'Add to cart' : 'Out of stock'}
                </button>
              </>
            ) : isLoading ? (
              <button type="button" className="pk-btn" disabled>Loading price…</button>
            ) : (
              <Link to="/products" className="pk-btn">See our cashews</Link>
            )}
          </div>
        </section>
        <p className="pk-fine">Based on one {dailyGm} gm handful per person, per day, and the approximate values on our pack label. A guide, not diet advice. Contains tree nuts.</p>
      </div>
    </div>
  );
}
