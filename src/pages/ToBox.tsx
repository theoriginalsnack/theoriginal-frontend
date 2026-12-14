import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { PageShell, Section, Bullets, Faq, Sloth } from '../components/content/Blocks';
import TOBox from '../components/TOBox';
import { BOX } from '../config/box.config';

export default function ToBox() {
  const [searchParams] = useSearchParams();
  const previewDiscount = searchParams.get('discount') === '1';

  const boxConfig = useMemo(
    () => (previewDiscount ? { ...BOX, discount: { ...BOX.discount, enabled: true } } : BOX),
    [previewDiscount],
  );

  return (
    <PageShell
      title="TO Box | Pack Your Own Palasa Cashew Box | The Original"
      description="Pack your own TO Box of real Palasa cashews. Mix W180, W240, W320, and 2 Splits in 350 gm or 500 gm pouches. Delivered across India."
    >
      <TOBox config={boxConfig} />

      <Section title="Good for" tone="paper">
        <Bullets
          items={[
            'Stocking up for the month',
            'Gifting someone a taste of Palasa',
            'Trying every grade in one go',
            'Sharing with friends or family',
          ]}
        />
        <Sloth>Your grades. Your sizes. One box. 🦥</Sloth>
      </Section>

      <Section title="Questions">
        <Faq
          items={[
            { q: 'What is a TO Box?', a: 'A custom carton you pack yourself with your favorite Palasa cashew grades and pouch sizes.' },
            { q: 'Can I mix grades and sizes?', a: 'Yes. Mix W180, W240, W320, and 2 Splits in any combination of 350 gm and 500 gm pouches up to the box weight limit.' },
            { q: 'What if I want Skinny cashews or a larger box?', a: 'Tap "Ask on WhatsApp" on the Skinny card or "Need more? Ask on WhatsApp" under your box and we will pack it for you.' },
          ]}
        />
      </Section>
    </PageShell>
  );
}
