import { PageShell, Hero, Section, Prose, Tiles, Bullets, Btn, Actions } from '../components/content/Blocks';
import { BRAND } from '../content/site';
import { priceTerms, useStoreSettings } from '../data/storeSettings';

export default function ShippingPolicyPage() {
  const settings = useStoreSettings();
  return (
    <PageShell
      title="Shipping Policy | The Original"
      description="We deliver Palasa cashews across India. Orders ship from Palasa and Hyderabad. Any delivery charge is shown before you pay."
    >
      <Hero eyebrow="Help" title="Shipping." sub="From Palasa to your door, across India." />

      <Section title="Where we ship from">
        <Tiles
          cols={3}
          items={[
            { title: 'Andhra Pradesh', body: 'Ships from our main hub in Palasa.' },
            { title: 'Telangana and Bangalore', body: 'Ships from our hub in Hyderabad.' },
            { title: 'Rest of India', body: 'We deliver all over India.' },
          ]}
        />
      </Section>

      <Section tone="paper" title="Charges and time">
        <Prose text={`Any delivery charge is shown before you pay. Time depends on your location.

Once your order ships, you get the courier name and a tracking link.`} />
        <Bullets
          items={[
            'Prices are per pack.',
            ...priceTerms(settings),
          ]}
        />
      </Section>

      <Section title="Delivery problems">
        <Prose text={`The courier tries more than once. If you will not be home, message us with your order ID and we will help reschedule.

Pack damaged when it arrives? Take a photo of the pack and the label and message us within 2 days. See Returns and support.`} />
        <Actions>
          <Btn href={BRAND.whatsapp('Hi The Original, I need help with my delivery. Order ID: ')}>WhatsApp {BRAND.phoneDisplay}</Btn>
          <Btn to="/refund-policy" ghost>Returns and support</Btn>
        </Actions>
      </Section>
    </PageShell>
  );
}
