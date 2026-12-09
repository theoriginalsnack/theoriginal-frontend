import { PageShell, Hero, Section, Faq, Btn, Actions } from '../components/content/Blocks';
import { BRAND } from '../content/site';
import { SITE_FAQS } from '../data/faqData';
import { priceTerms, useStoreSettings } from '../data/storeSettings';


export default function FaqPage() {
  const settings = useStoreSettings();
  // The price answer reflects the live GST and delivery settings.
  const items = SITE_FAQS.map((f) => ({ q: f.question, a: f.question === 'What is the final price?' ? ['Prices are per pack.', ...priceTerms(settings)].join(' ') : f.answer }));
  return (
    <PageShell title="FAQ | The Original Palasa Cashews" description="Answers about Palasa cashews, W grades, pack sizes, ordering, delivery and storage.">
      <Hero title="Questions, answered." />
      <Section>
        <Faq items={items} />
        <Actions>
          <Btn to="/products">Shop cashews</Btn>
          <Btn href={BRAND.whatsapp()} ghost>Need help? WhatsApp us on {BRAND.phoneDisplay}</Btn>
        </Actions>
      </Section>
    </PageShell>
  );
}
