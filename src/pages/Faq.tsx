import { PageShell, Hero, Section, Faq, Btn, Actions } from '../components/content/Blocks';
import { BRAND } from '../content/site';
import { SITE_FAQS } from '../data/faqData';
import { useCatalog } from '../data/catalog';
import { packSizesText } from '../data/boxProducts';
import { priceTerms, useStoreSettings } from '../data/storeSettings';


export default function FaqPage() {
  const settings = useStoreSettings();
  const packs = packSizesText(useCatalog().products);
  // These answers follow the live settings and the pack sizes in Admin.
  const live: Record<string, string> = {
    'What is the final price?': ['Prices are per pack.', ...priceTerms(settings)].join(' '),
    ...(packs && { 'Which pack sizes do you have?': `${packs}.` }),
  };
  const items = SITE_FAQS.map((f) => ({ q: f.question, a: live[f.question] ?? f.answer }));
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
