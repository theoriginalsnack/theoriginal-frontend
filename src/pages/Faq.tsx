import { PageShell, Hero, Section, Faq, Btn, Actions } from '../components/content/Blocks';
import { BRAND } from '../content/site';
import { SITE_FAQS } from '../data/faqData';


export default function FaqPage() {
  return (
    <PageShell title="FAQ | The Original Palasa Cashews" description="Answers about Palasa cashews, W grades, pack sizes, ordering, delivery and storage.">
      <Hero title="Questions, answered." />
      <Section>
        <Faq items={SITE_FAQS.map((f) => ({ q: f.question, a: f.answer }))} />
        <Actions>
          <Btn to="/products">Shop cashews</Btn>
          <Btn href={BRAND.whatsapp()} ghost>Need help? WhatsApp us on {BRAND.phoneDisplay}</Btn>
        </Actions>
      </Section>
    </PageShell>
  );
}
