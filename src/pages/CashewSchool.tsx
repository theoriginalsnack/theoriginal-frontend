import { PageShell, Hero, Section, Prose, Steps, Table, Bullets, Btn, Actions } from '../components/content/Blocks';

export default function CashewSchool() {
  return (
    <PageShell
      title="Cashew School | Cashew Grades W180, W240, W320 Explained | The Original"
      description="What does W180 mean? Learn cashew sizes, which grade to buy for snacking, gifting or cooking, and how a cashew goes from tree to doorstep."
    >
      <Hero title="Cashew School." sub="Five minutes. You will never buy cashews blindly again." />

      <Section eyebrow="Lesson 1" title="What does the W mean?">
        <Prose text="In the cashew trade, W stands for whole. The number is the grade of the whole kernel. Smaller number, bigger and pricier nut. That is the whole rule." />
      </Section>

      <Section eyebrow="Lesson 2" title="Which one should I buy?" tone="paper">
        <Table
          head={['Grade', 'What it is', 'Good for']}
          rows={[
            ['W180', 'Largest whole kernel', 'Gifting, special days, eating whole'],
            ['W240', 'Medium whole kernel', 'Snacking and cooking, the all-rounder'],
            ['W320', 'Smallest whole kernel', 'Daily cooking, sweets, kheer'],
            ['Skinny', 'Thin brown skin left on', 'Snacking and cooking, skin-on lovers'],
            ['2 Splits', 'Kernel split in halves', 'Pastes, gravies, cakes, cashew milk'],
          ]}
        />
        <p className="cp-callout">Eat it: W180 or W240. Cook with it: W320. Blend it: Splits.</p>
      </Section>

      <Section eyebrow="Lesson 3" title="Tree to doorstep in 6 steps">
        <Steps
          items={[
            { title: 'It grows on a tree', body: 'The cashew nut hangs outside the cashew apple, inside a hard shell.' },
            { title: 'Harvest and dry', body: 'The nuts are picked and dried.' },
            { title: 'Shelling', body: 'The hard shell is cracked open to get the kernel.' },
            { title: 'Peeling', body: 'The thin brown skin is taken off. Keep it on and you get Skinny.' },
            { title: 'Grading and sorting', body: 'Kernels are sorted by size into W180, W240, W320, Splits and more.' },
            { title: 'Pack and ship', body: 'The cashews are packed and sent to you.' },
          ]}
        />
      </Section>

      <Section eyebrow="Lesson 4" title="Why Palasa?" tone="navy">
        <Prose text={'Palasa, in Andhra Pradesh, is known across India as the cashew capital. Cashew is a way of life here. Families, farms and processing units have been around it for generations. When people say “Palasa cashew”, they are talking about this place.\n\nWe are from here. That is why we started this.'} />
      </Section>

      <Section eyebrow="Lesson 5" title="How to spot a mixed pack">
        <Bullets
          items={[
            'Open the pack and look. Are the cashews close to the same size and shape?',
            'Big and small mixed together means mixed grades.',
            'A lot of crumbs and small pieces at the bottom means broken pieces.',
            'A plain pack with no grade written on it is a clue too.',
          ]}
        />
        <p className="cp-callout">Every Original pack carries its grade, so you always know what you are buying.</p>
      </Section>

      <Section eyebrow="Lesson 6" title="How to store cashews" tone="paper">
        <Bullets items={['Keep them in a cool, dry place, away from direct sunlight.', 'Zip the pouch every time.', 'Refrigeration is recommended.']} />
      </Section>

      <Section eyebrow="Lesson 7" title="How home delivery works">
        <Prose text="We are the first brand bringing Palasa cashews to your doorstep. Pick your grade and pack, add it to your cart and check out. We pack it and send it. Andhra Pradesh orders go from Palasa. Telangana and Bangalore orders go from Hyderabad. We deliver across India." />
      </Section>

      <Section title="Now you know your W. Pick your grade." tone="navy">
        <Actions><Btn to="/products">Shop cashews</Btn></Actions>
      </Section>
    </PageShell>
  );
}
