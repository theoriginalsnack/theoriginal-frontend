import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PageShell, Hero, Section, Table, Small, Sloth } from '../components/content/Blocks';
import { useCatalog, allOptions, fromOption, PURPOSES, type Product } from '../data/catalog';
import { useShop } from '../context/ShopContext';
import { plan, splitPacks, suggest, gramsOf, PURPOSE_LABEL, type Purpose } from '../lib/packPlan';
import { applyToBox, TO_BOX_SIZE } from '../lib/toBox';
import { useStoreSettings, taxNote, deliveryNote } from '../data/storeSettings';
import { inr } from '../lib/format';

const HANDFULS = [{ gm: 15, label: 'Light: 15 gm' }, { gm: 30, label: 'Regular: 30 gm' }, { gm: 45, label: 'Big: 45 gm' }];
const DAYS = [{ d: 15, label: '15 days' }, { d: 30, label: '1 month' }, { d: 60, label: '2 months' }];
const gmText = (n: number) => (n >= 1000 && n % 100 === 0 ? `${n / 1000} kg` : `${n.toLocaleString('en-IN')} gm`);

function Chips<T extends string | number>({ value, options, onChange, label }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="cp-chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" className="cp-chip" aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

/** Products the calculator can plan with: published, with at least one pack that has a weight. */
function useCandidates() {
  const { products } = useCatalog();
  return useMemo(
    () =>
      products
        .map((p) => ({ product: p, id: p.id, calculatorFor: p.calculatorFor, minPrice: fromOption(p)?.price ?? Infinity, inStock: allOptions(p).some((o) => o.inStock) }))
        .filter((c) => allOptions(c.product).some((o) => gramsOf(o.size))),
    [products],
  );
}

const sizesOf = (p: Product) => [...new Set(allOptions(p).map((o) => gramsOf(o.size)).filter((g): g is number => Boolean(g)))];

export default function PackCalculator() {
  const candidates = useCandidates();
  const { addToCart } = useShop();
  const settings = useStoreSettings();
  const [people, setPeople] = useState(4);
  const [daily, setDaily] = useState(30);
  const [purpose, setPurpose] = useState<Purpose>('snacking');
  const [days, setDays] = useState(30);
  const [shown, setShown] = useState(false);
  const [adding, setAdding] = useState(false);

  const picks = suggest(candidates, purpose);
  // Pack sizes from the first suggested product (e.g. 500 gm + 350 gm).
  const r = plan(people, daily, days, picks[0] ? sizesOf(picks[0].product) : undefined);
  const lines = splitPacks(r.packs, picks.map((c) => c.id)).map((l) => {
    const product = picks.find((c) => c.id === l.id)?.product;
    return { ...l, product, option: product ? allOptions(product).find((o) => gramsOf(o.size) === l.gm) : undefined };
  });
  const packCount = r.packs.big + r.packs.small;
  const cost = lines.reduce((n, l) => n + (l.option?.price ?? 0) * l.qty, 0);
  const boxSave = applyToBox(lines.filter((l) => l.option).map((l) => ({ quantity: l.qty, price: l.option!.price }))).boxDiscount;
  const packsText = [r.packs.big && `${r.packs.big} × ${gmText(r.packs.bigGm)}`, r.packs.small && `${r.packs.small} × ${gmText(r.packs.smallGm)}`].filter(Boolean).join(' + ');
  const productText = picks.map((c) => c.product.shortName).join(' + ');
  const notes = [taxNote(settings), deliveryNote(settings)].filter(Boolean).join(' · ');

  const addAll = async () => {
    setAdding(true);
    try {
      const ready = lines.filter((l) => l.option);
      for (const [i, l] of ready.entries()) {
        if (!(await addToCart(l.option!.variantId, l.qty, i === ready.length - 1))) break;
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <PageShell
      title="Cashew Pack Calculator | How Much Cashew Do I Need? | The Original"
      description="Tell us how many people are eating and how much they snack. We plan the products and packs for your home, with protein and energy per day. Order online."
    >
      <Hero title="How much cashew does your home need?" sub="Tell us who is eating. We plan the packs." />
      <Section>
        <div className="cp-two">
          <div className="cp-panel">
            <div className="cp-q">
              <p className="cp-q-label" id="q-people">1. How many people are eating?</p>
              <div className="cp-stepper" role="group" aria-labelledby="q-people">
                <button type="button" aria-label="Fewer people" disabled={people <= 1} onClick={() => setPeople(people - 1)}>−</button>
                <output aria-live="polite">{people}</output>
                <button type="button" aria-label="More people" disabled={people >= 10} onClick={() => setPeople(people + 1)}>+</button>
              </div>
            </div>
            <div className="cp-q">
              <p className="cp-q-label">2. Daily handful per person</p>
              <Chips label="Daily handful" value={daily} onChange={setDaily} options={HANDFULS.map((h) => ({ v: h.gm, label: h.label }))} />
            </div>
            <div className="cp-q">
              <p className="cp-q-label">3. What is it for?</p>
              <Chips label="What is it for" value={purpose} onChange={setPurpose} options={PURPOSES.map((k) => ({ v: k, label: PURPOSE_LABEL[k] }))} />
            </div>
            <div className="cp-q">
              <p className="cp-q-label">4. For how long?</p>
              <Chips label="For how long" value={days} onChange={setDays} options={DAYS.map((d) => ({ v: d.d, label: d.label }))} />
            </div>
            <button type="button" className="cp-btn cp-btn-primary" onClick={() => setShown(true)}>Plan my packs</button>
          </div>

          {shown && (
            <div className="cp-panel" aria-live="polite">
              {picks.length === 0 ? (
                <p className="cp-lead">Our shop is being restocked. Please check back soon.</p>
              ) : (
                <>
                  <div className="cp-result">
                    <div className="cp-result-row"><span>Total you need</span><b>{gmText(r.totalGm)}</b></div>
                    <div className="cp-result-row"><span>Your packs</span><b>{packsText}</b></div>
                    <div className="cp-result-row"><span>We suggest</span><b>{productText}</b></div>
                    <div className="cp-result-row"><span>Per person, per day</span><b>About {r.perPerson.protein} gm protein and {r.perPerson.kcal} kcal</b></div>
                    <div className="cp-result-row"><span>Whole home, per day</span><b>About {r.home.protein} gm protein and {r.home.kcal.toLocaleString('en-IN')} kcal</b></div>
                    <div className="cp-result-row"><span>Estimated cost</span><b>{inr(cost)}{boxSave > 0 && ` · ${inr(cost - boxSave)} with TO Box`}</b></div>
                  </div>
                  <Small>{[picks[0].product.hook, notes].filter(Boolean).join(' ')}</Small>
                  {packCount >= TO_BOX_SIZE && (
                    <p className="cp-callout">Your plan has {TO_BOX_SIZE} or more packs. Pick any {TO_BOX_SIZE} in a <Link to="/to-box">TO Box</Link> and save 10% more. Added to cart, it applies automatically.</p>
                  )}
                  <div className="cp-actions">
                    <button type="button" className="cp-btn cp-btn-primary" disabled={adding || lines.some((l) => !l.option)} onClick={addAll}>
                      {adding ? 'Adding…' : 'Add all to cart'}
                    </button>
                    <Link to="/to-box" className="cp-btn cp-btn-ghost">Make it a TO Box</Link>
                  </div>
                  <Sloth>The calculator does the maths. You stay lazy. 🦥</Sloth>
                </>
              )}
            </div>
          )}
        </div>
      </Section>

      {candidates.length > 0 && (
        <Section title="What do we suggest?" tone="paper">
          <Table
            head={['What it is for', 'We suggest', 'Why']}
            rows={PURPOSES.map((k) => {
              const s = suggest(candidates, k);
              return [PURPOSE_LABEL[k], s.map((c) => c.product.shortName).join(' + '), s.map((c) => c.product.hook || c.product.cardLine).filter(Boolean).join(' ')];
            })}
          />
          <Small>
            Protein and energy are approximate and come from our pack label. This is a guide to plan how much to buy, not diet advice.
            Cashews are rich in energy, so enjoy them as part of a balanced diet. Contains tree nuts.
          </Small>
        </Section>
      )}
    </PageShell>
  );
}
