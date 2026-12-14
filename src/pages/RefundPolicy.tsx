import { PageShell, Hero, Section, Prose, Bullets, Btn, Actions, Small } from '../components/content/Blocks';
import { BRAND } from '../content/site';

export default function RefundPolicyPage() {
  return (
    <PageShell
      title="Returns & Support | The Original"
      description="Something wrong with your order? Message us on WhatsApp within 2 days of delivery with a photo of the pack and label. We will make it right."
    >
      <Hero eyebrow="Help" title="Returns and support." sub="If something is wrong with your order, we will make it right." />

      <Section title="Something wrong with your order?">
        <Prose text={`Message us on WhatsApp within 2 days of delivery. Send a photo of the pack and the label. We will look into it and make it right.

Because this is food, we cannot take back opened packs for a change of mind.`} />
        <Actions>
          <Btn href={BRAND.whatsapp('Hi The Original, something is wrong with my order. Order ID: ')}>WhatsApp {BRAND.phoneDisplay}</Btn>
          <Btn href={`mailto:${BRAND.email}`} ghost>{BRAND.email}</Btn>
        </Actions>
      </Section>

      <Section tone="paper" title="Cancelling an order">
        <Prose text={`Need to cancel? Message us with your order ID before the order is dispatched and we will cancel it and refund you in full.

Once the pack is with the courier, it cannot be recalled.`} />
      </Section>

      <Section title="How refunds work">
        <Bullets
          items={[
            'Approved refunds go back to the way you paid. Cash on delivery orders are refunded to your bank account or UPI.',
            'We start the refund within 5–7 business days of approval. Your bank may take 3–5 more business days to show it.',
            'Money taken but no order confirmed? The payment gateway reverses it automatically within 5–7 business days. Still missing after that? Send us the bank reference (UTR).',
            'If a parcel comes back because of a wrong address or nobody was available, we can send it again. The extra delivery charge is yours.',
          ]}
        />
        <Small>
          {BRAND.address} · FSSAI Lic. No. {BRAND.fssai} · Support 24/7 on WhatsApp and call: {BRAND.phoneDisplay}
        </Small>
      </Section>
    </PageShell>
  );
}
