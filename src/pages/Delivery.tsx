import { PageShell, Hero, Section, Tiles, Bullets } from '../components/content/Blocks';
import { BRAND } from '../content/site';
import { priceTerms, useStoreSettings } from '../data/storeSettings';

export default function Delivery() {
  const settings = useStoreSettings();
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
          Pick your grade and pack on the website, add to cart and check out.
        </p>
        <div className="cp-ask cp-ask-left">
          <span>Need help?</span>
          <a className="cp-btn cp-btn-primary" href={BRAND.whatsapp()} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
          <a className="cp-btn cp-btn-line" href={`tel:${BRAND.phoneE164}`}>Call {BRAND.phoneDisplay}</a>
          <a className="cp-btn cp-btn-line" href={`mailto:${BRAND.email}`}>Email us</a>
        </div>
      </Section>
      <Section title="Good to know">
        <Bullets
          items={[
            'Prices are per pack.',
            ...priceTerms(settings),
            'Delivery time depends on your location.',
          ]}
        />
      </Section>
    </PageShell>
  );
}
