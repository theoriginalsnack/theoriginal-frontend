import { useState } from 'react';
import { PageShell, Hero, Section, Steps, Table, Bullets, Faq, Small, Sloth } from '../components/content/Blocks';
import { useCatalog } from '../data/catalog';
import { useShop } from '../context/ShopContext';
import { applyToBox, TO_BOX_SIZE } from '../lib/toBox';
import { inr } from '../lib/format';

type Slot = { slug: string; size: string };
const EMPTY: Slot = { slug: '', size: '500 gm' };

export default function ToBox() {
  const { products } = useCatalog();
  const { addToCart } = useShop();
  const [slots, setSlots] = useState<Slot[]>(Array(TO_BOX_SIZE).fill(EMPTY));
  const [adding, setAdding] = useState(false);

  const cashews = products.filter((p) => p.category === 'cashews' && p.options.length > 0);
  const optionFor = (s: Slot) => cashews.find((p) => p.id === s.slug)?.options.find((o) => o.size === s.size) ?? null;
  const picked = slots.map(optionFor).filter((o): o is NonNullable<typeof o> => Boolean(o));
  const full = picked.length === TO_BOX_SIZE;
  const listTotal = picked.reduce((n, o) => n + o.price, 0);
  const save = full ? applyToBox(picked.map((o) => ({ quantity: 1, price: o.price }))).boxDiscount : 0;
  const setSlot = (i: number, patch: Partial<Slot>) => setSlots((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const addBox = async () => {
    setAdding(true);
    try {
      const qty = new Map<string, number>();
      for (const o of picked) qty.set(o.variantId, (qty.get(o.variantId) ?? 0) + 1);
      const entries = [...qty.entries()];
      for (const [i, [variantId, q]] of entries.entries()) {
        if (!(await addToCart(variantId, q, i === entries.length - 1))) break;
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <PageShell
      title="TO Box | Pick Any 4 Cashew Packs, Save 10% More | The Original"
      description="Pick any 4 packs of Palasa cashews and get 10% additional off. Mix grades and sizes. Order online. Delivered across India."
    >
      <Hero eyebrow="TO Box" title="Pick any 4. Save 10% more." sub="Four packs, your choice. Mix grades. Mix sizes. The 10% comes off at checkout." />

      <Section title="How it works">
        <Steps
          items={[
            { title: 'Pick any 4 packs.', body: 'Any grade, 350 gm or 500 gm.' },
            { title: 'Fill your TO Box.' },
            { title: '10% additional off your 4 packs, applied automatically.' },
          ]}
        />
      </Section>

      <Section id="builder" title="Build your box" tone="paper">
        <div className="cp-slots">
          {slots.map((s, i) => {
            const opt = optionFor(s);
            return (
              <div key={i} className={`cp-slot${opt ? ' is-filled' : ''}`}>
                <p className="cp-slot-title">Pack {i + 1}</p>
                <select aria-label={`Pack ${i + 1} grade`} value={s.slug} onChange={(e) => setSlot(i, { slug: e.target.value })}>
                  <option value="">Pick a pack</option>
                  {cashews.map((p) => <option key={p.id} value={p.id}>{p.shortName}</option>)}
                </select>
                <select aria-label={`Pack ${i + 1} size`} value={s.size} onChange={(e) => setSlot(i, { size: e.target.value })} disabled={!s.slug}>
                  {(cashews.find((p) => p.id === s.slug)?.options ?? [{ size: '500 gm' }, { size: '350 gm' }]).map((o) => (
                    <option key={o.size} value={o.size}>{o.size}</option>
                  ))}
                </select>
                {opt && <b>{inr(opt.price)}{!opt.inStock && ' · Back soon'}</b>}
              </div>
            );
          })}
        </div>

        <p className="cp-progress" aria-live="polite">
          {full ? 'Your TO Box is full. 10% off applied.' : `${picked.length} of 4 picked. Pick ${TO_BOX_SIZE - picked.length} more to unlock 10% off.`}
        </p>
        <div className="cp-bar" aria-hidden="true"><span style={{ transform: `scaleX(${picked.length / TO_BOX_SIZE})` }} /></div>

        <div className="cp-result">
          <div className="cp-result-row"><span>At pack price</span><b>{inr(listTotal)}</b></div>
          <div className="cp-result-row"><span>Your TO Box total</span><b>{inr(listTotal - save)}</b></div>
          {save > 0 && <div className="cp-result-row"><span>You save</span><b>{inr(save)}</b></div>}
        </div>
        <div className="cp-actions">
          <button type="button" className="cp-btn cp-btn-primary" disabled={!full || adding || picked.some((o) => !o.inStock)} onClick={addBox}>
            {adding ? 'Adding…' : 'Add TO Box to cart'}
          </button>
        </div>
        <Small>10% is taken off the total of your 4 packs. 5% GST is added at billing. Delivery extra.</Small>
      </Section>

      <Section title="What you save">
        <Table
          head={['Your 4 packs', 'At pack price', 'After 10%', 'You save']}
          rows={[
            ['4 × W240, 500 gm', '₹2,400', '₹2,160', '₹240'],
            ['W180, W240, W320, 2 Splits, all 500 gm', '₹2,500', '₹2,250', '₹250'],
            ['2 × W320 + 2 × 2 Splits, all 350 gm', '₹1,640', '₹1,476', '₹164'],
            ['W180 500 gm, W240 350 gm, W320 350 gm, 2 Splits 500 gm', '₹2,150', '₹1,935', '₹215'],
          ]}
        />
      </Section>

      <Section title="Good for" tone="paper">
        <Bullets items={['Stocking up for the month', 'Gifting someone a taste of Palasa', 'Trying every grade in one go', 'Sharing with friends or family']} />
        <Sloth>Four packs. One checkout. Zero effort. 🦥</Sloth>
      </Section>

      <Section title="Questions">
        <Faq
          items={[
            { q: 'What is a TO Box?', a: 'A pack of 4. You pick any 4 packs and get 10% additional off.' },
            { q: 'Can I mix grades and sizes?', a: 'Yes. Any grade, 350 gm or 500 gm, in any mix. The same pack can repeat.' },
            { q: 'Where does the 10% come off?', a: 'On the total of your 4 packs, automatically at checkout, before GST.' },
            { q: 'Can I order more than one TO Box?', a: 'Yes. Each box needs 4 packs. 8 packs in your cart make 2 boxes.' },
          ]}
        />
      </Section>
    </PageShell>
  );
}
