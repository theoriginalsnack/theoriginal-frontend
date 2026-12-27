import { PageShell, Section, Bullets, Faq, Sloth } from '../components/content/Blocks';
import TOBox from '../components/TOBox';

export default function ToBox() {
  return (
    <PageShell
      title="TO Box | Pack Your Own Palasa Cashew Box | The Original"
      description="Pack your own TO Box of real Palasa cashews. Mix any grades and pack sizes. Save 5% up to 2 kg, 10% over 2 kg, 15% over 5 kg."
    >
      <TOBox />

      <Section title="Good for" tone="paper">
        <Bullets
          items={[
            'Stocking up for the month',
            'Gifting someone a taste of Palasa',
            'Trying every grade in one go',
            'Sharing with friends or family',
          ]}
        />
        <Sloth>Your grades. Your sizes. One box.</Sloth>
      </Section>

      <Section title="Questions">
        <Faq
          items={[
            { q: 'What is a TO Box?', a: 'A custom carton you pack yourself with your favorite Palasa cashew grades and pouch sizes.' },
            { q: 'Can I mix grades and sizes?', a: 'Yes. Mix any grades and pack sizes. The more it weighs, the more you save.' },
            { q: 'How much do I save?', a: '5% on a box up to 2 kg, 10% over 2 kg up to 5 kg, and 15% above 5 kg. It applies to your whole bag at checkout.' },
            { q: 'What if I want a larger box?', a: 'Add as much as you like. For very large or bulk orders, tap "Bulk order? Ask on WhatsApp" under your box.' },
          ]}
        />
      </Section>
    </PageShell>
  );
}
