import { PageShell, Hero, Section, Tiles, Bullets } from '../components/content/Blocks';
import { BRAND } from '../content/site';

export default function Delivery() {
  return (
    <PageShell
      title="Delivery | Palasa Cashews Delivered Across India | The Original"
      description="We deliver Palasa cashews across India. Orders ship from Palasa and Hyderabad. See how ordering and delivery works."
    >
      <Hero title="From Palasa to your door." sub="We are the first brand bringing Palasa cashews to your doorstep. Real Palasa cashew, sent straight to you." />
      <Section title="Where we ship from">
        <Tiles
          items={[
            { title: 'Andhra Pradesh', body: 'Ships from our main hub in Palasa.' },
            { title: 'Telangana and Bangalore', body: 'Ships from our hub in Hyderabad.' },
            { title: 'Rest of India', body: 'We deliver all over India.' },
          ]}
        />
      </Section>
      <Section title="How to order" tone="paper">
        <p className="cp-lead">
          Pick your grade and pack on the website, add to cart and check out. Need help?{' '}
          <a href={BRAND.whatsapp()} target="_blank" rel="noopener noreferrer">WhatsApp</a> or{' '}
          <a href={`tel:${BRAND.phoneE164}`}>call {BRAND.phoneDisplay}</a>, or write to{' '}
          <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>.
        </p>
      </Section>
      <Section title="Good to know">
        <Bullets
          items={[
            'Prices are per pack.',
            '5% GST is added at billing.',
            'Delivery charges are extra and shown at checkout before you pay.',
            'Delivery time depends on your location.',
            'Prices may change with market rates.',
          ]}
        />
      </Section>
    </PageShell>
  );
}
