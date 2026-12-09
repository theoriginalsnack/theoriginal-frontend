import { useState, type FormEvent } from 'react';
import { PageShell, Hero, Section, Tiles, Steps, Table, Faq, Btn } from '../components/content/Blocks';
import { BRAND } from '../content/site';
import { useCatalog } from '../data/catalog';
import { useStoreSettings } from '../data/storeSettings';

const ROLES = ['Retailer', 'Distributor', 'Corporate gifting', 'Event planner', 'Food business', 'Reseller'];

function EnquiryForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [invalid, setInvalid] = useState<string[]>([]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const missing = ['name', 'phone', 'city', 'role'].filter((k) => !f[k]?.trim());
    if (!/^\+?[\d\s-]{10,15}$/.test(f.phone ?? '')) missing.push('phone');
    setInvalid(missing);
    if (missing.length) return setMsg({ ok: false, text: 'Something is missing. Check the highlighted fields.' });
    const text = [
      'Bulk enquiry — The Original',
      `Name: ${f.name}`,
      f.business && `Business: ${f.business}`,
      `Phone: ${f.phone}`,
      f.email && `Email: ${f.email}`,
      `City: ${f.city}`,
      `I am a: ${f.role}`,
      f.grades && `Products and quantity: ${f.grades}`,
      f.message && `Message: ${f.message}`,
    ].filter(Boolean).join('\n');
    window.open(BRAND.whatsapp(text), '_blank', 'noopener');
    setMsg({ ok: true, text: 'Got it. We will call you soon to set up a quick chat.' });
  };
  const bad = (k: string) => invalid.includes(k) || undefined;

  return (
    <form className="cp-form" onSubmit={submit} noValidate>
      <label className="cp-field">Name<input name="name" autoComplete="name" aria-invalid={bad('name')} /></label>
      <label className="cp-field">Business name<input name="business" autoComplete="organization" /></label>
      <label className="cp-field">Phone<input name="phone" type="tel" autoComplete="tel" inputMode="tel" aria-invalid={bad('phone')} /></label>
      <label className="cp-field">Email<input name="email" type="email" autoComplete="email" /></label>
      <label className="cp-field">City<input name="city" autoComplete="address-level2" aria-invalid={bad('city')} /></label>
      <label className="cp-field">I am a
        <select name="role" defaultValue="" aria-invalid={bad('role')}>
          <option value="" disabled>Choose one</option>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <label className="cp-field cp-full">Products and quantity needed<input name="grades" placeholder="e.g. 20 kg of one product, 10 kg of another" /></label>
      <label className="cp-field cp-full">Message<textarea name="message" /></label>
      {msg && <p className={`cp-form-msg ${msg.ok ? 'is-ok' : 'is-error'}`} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
      <div className="cp-full"><button type="submit" className="cp-btn cp-btn-primary">Ask for a sample</button></div>
    </form>
  );
}

export default function BulkOrders() {
  const { products } = useCatalog();
  const settings = useStoreSettings();
  return (
    <PageShell
      title="Bulk Orders | Wholesale Palasa Cashews, Corporate Gifting | The Original"
      description="Bulk Palasa cashews for retailers, distributors, corporate gifting, event planners and food businesses. Pan India delivery. Ask for a sample."
    >
      <Hero title="Bulk orders, done properly." sub="Palasa cashews for retailers, distributors, gifting teams, event planners and food businesses.">
        <Btn href="#enquiry">Ask for a sample</Btn>
        <Btn href={`tel:${BRAND.phoneE164}`} ghost>Call us: {BRAND.phoneDisplay}</Btn>
      </Hero>

      <Section title="Who it is for">
        <Tiles
          items={[
            { title: 'Retailers and distributors', body: 'A grade that sells, in a pack that looks premium on the shelf.' },
            { title: 'Corporate gifting', body: 'Cashews in packaging people are happy to receive.' },
            { title: 'Event planners', body: 'Large quantities, on time.' },
            { title: 'Sweet shops, caterers, bakeries', body: 'Grades made for sweets, gravies and bakes.' },
            { title: 'Resellers', body: 'Build your dry fruit shelf with one brand.' },
          ]}
        />
      </Section>

      <Section title="Why stock The Original" tone="navy">
        <Tiles
          items={[
            { title: 'Palasa origin', body: 'A name buyers already know.' },
            { title: 'No stock-outs', body: '6+ processing partners in the Palasa belt.' },
            { title: 'Clean grading', body: 'One grade per pack. No mixing.' },
            { title: 'Packaging that sells', body: 'A premium look on any shelf.' },
            { title: '24/7 support', body: 'We are a message or a call away.' },
            { title: 'Pan India delivery', body: 'We supply all over India.' },
          ]}
        />
      </Section>

      <Section title="What you can order in bulk">
        {products.length > 0 && (
          <Tiles cols={products.length >= 5 ? 5 : products.length >= 4 ? 4 : 3} items={products.map((p) => ({ title: p.shortName, body: p.hook || p.cardLine, to: `/products/${p.id}` }))} />
        )}
        <p className="cp-callout">Bulk rates on request.</p>
      </Section>

      <Section title="How it works" tone="paper">
        <Steps
          items={[
            { title: 'Fill the form or call us.', body: 'We set up a quick voice chat.' },
            { title: 'We send you a sample.' },
            { title: 'You place your order.' },
            { title: '50% advance before dispatch.' },
            { title: 'Delivered within 7 days of order.', body: 'Depends on location.' },
          ]}
        />
      </Section>

      <Section title="Terms at a glance">
        <Table
          head={['Term', 'Detail']}
          rows={[
            ['Samples', 'Provided after the voice chat.'],
            ['Payment', '50% advance before dispatch.'],
            ['Delivery time', 'Within 7 days of order. Depends on location.'],
            ['Delivery area', 'Pan India. Charges and time as per actual location.'],
            ['GST', `${settings.pricesIncludeGst ? `Prices include ${settings.gstRate}% GST.` : `${settings.gstRate}% GST added at billing.`} GST invoice on every order.`],
            ['Minimum order', 'Ask us. It depends on the grade and city.'],
          ]}
        />
        <p className="cp-lead">Coming soon for your shelf: flavoured cashews (Chocolate, Coriander and Tandoori), plus more dry fruits, so you can build your whole dry fruit shelf with one brand.</p>
      </Section>

      <Section id="enquiry" title="Ask for a sample" tone="paper">
        <EnquiryForm />
      </Section>

      <Section title="Questions">
        <Faq
          items={[
            { q: 'Can I get a sample first?', a: 'Yes. We send a sample after a quick voice chat.' },
            { q: 'What is the minimum order?', a: 'It depends on the grade and your city. Tell us what you need in the form and we will confirm on the call.' },
            { q: 'How does payment work?', a: '50% advance before dispatch.' },
            { q: 'How long does delivery take?', a: 'Within 7 days of order. It depends on your location.' },
            { q: 'Do you deliver across India?', a: 'Yes. Pan India delivery is available.' },
            { q: 'Will I get the same grade every time?', a: 'Yes. Every pack is one grade, with no mixing.' },
            { q: 'Will you run out of stock?', a: 'We work with 6+ processing partners in the Palasa belt, so we are set up not to.' },
            { q: 'I only need a few packs. What do I do?', a: 'Try a TO Box. Pick any 4 packs and save 10% more.' },
          ]}
        />
      </Section>
    </PageShell>
  );
}
