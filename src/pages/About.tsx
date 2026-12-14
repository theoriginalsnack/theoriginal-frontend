import { PageShell, Section, Prose, Tiles, Sloth, Small, Btn, Actions } from '../components/content/Blocks';
import LazyDroneVideo from '../components/LazyDroneVideo';
import { BRAND } from '../content/site';

export default function AboutPage() {
  return (
    <PageShell
      title="About The Original | Palasa Cashews, Our Story"
      description="We are from Palasa, India’s cashew capital. Read why we started The Original: one grade per pack, nothing broken, premium packing, delivered to your door."
    >
      <Section tone="navy">
        <div
          className="about-drone-card"
          style={{ maxWidth: 780, margin: '0 auto 44px', border: '1px solid rgba(201, 164, 85, 0.35)' }}
        >
          <LazyDroneVideo />
        </div>
        <p className="cp-eyebrow">Our story</p>
        <h1 className="cp-title">We are from Palasa.</h1>
        <p className="cp-sub">A small town in Andhra. A big deal in cashews.</p>
      </Section>

      <Section title="The Palasa story">
        <Prose text={`Palasa, Andhra Pradesh, is known across India as the cashew capital. Cashew here is not a trend. It is a way of life.

Yet if you live in a city, finding real Palasa cashew is a hunt.

We wanted a simple habit. In the middle of searching for nuts, people should look for the original.`} />
      </Section>

      <Section tone="paper" title="Why we started">
        <Prose text={`Our founder grew up in Palasa. He knows how a real Palasa cashew tastes and how it crunches. He knows how it is grown.

Then he saw how it was sold outside. Packs with mixed sizes. Broken pieces thrown in. Plain pouches that made a famous village look like a “local brand”. Every pack like that hurt the name of Palasa cashew. The same thing was happening with other dry fruits too.

He did not want to just complain. So he built the fix.`} />
      </Section>

      <Section title="What we fixed">
        <Tiles
          cols={5}
          items={[
            { title: 'One grade per pack', body: 'No mixing of sizes.' },
            { title: 'No broken pieces', body: 'Whole grades stay whole. Splits are sold as splits.' },
            { title: 'Proper packaging', body: 'A premium look for a cashew that deserves it.' },
            { title: 'Home delivery', body: 'We are the first brand bringing Palasa cashews to your doorstep.' },
            { title: 'Always in stock', body: 'Many partners, so no “out of stock”.' },
          ]}
        />
      </Section>

      <Section tone="paper" title="How we work">
        <Prose text="We work with 6+ processing partners in the Palasa belt. Every partner holds GST and FSSAI registrations. We agree prices and terms with each of them. Because there are many, we never run out. That is our promise to you." />
        <Tiles
          cols={3}
          items={[
            { title: '6+', body: 'processing partners in the Palasa belt' },
            { title: '1', body: 'grade in every pack' },
            { title: '0', body: 'added colours and preservatives' },
          ]}
        />
      </Section>

      <Section tone="navy" title="Why a sloth?">
        <Prose text="The sloth is the laziest animal on earth. It is our mascot because it stands for protein and strength, the lazy way. Just eat dry fruits. Ours come from the place where cashew actually grows. You do not have to do much. Open the pack." />
        <Sloth>Cashew is a source of plant protein. 🦥</Sloth>
      </Section>

      <Section title="What we believe">
        <Tiles
          cols={5}
          items={[
            { title: 'No Mixing', body: 'One grade per pack.' },
            { title: 'Multiple Manufacturers', body: 'So there is always stock.' },
            { title: 'Palasa Cashews', body: 'Real origin, not a label.' },
            { title: 'Great Packaging', body: 'Looks as good as it tastes.' },
            { title: '24/7 Support', body: 'Message or call us anytime.' },
          ]}
        />
      </Section>

      <Section tone="paper" title="A note from the founder">
        <Prose text={`I grew up around cashew. Palasa is home. So when I saw Palasa cashew being mixed, broken and packed in plain pouches, it felt personal.

The Original is my answer. One grade in every pack. Nothing broken. Packed properly and sent to your door.

If you have been searching for real Palasa cashew, I hope it ends here.`} />
        <Small>Chennuru Dhanavardhana, Founder, The Original</Small>
      </Section>

      <Section title="What is next">
        <Prose text="Chocolate cashews made with pure Palasa cashews, the first of their kind. Then more dry fruits, so you can find everything in one place." />
      </Section>

      <Section tone="navy" title={BRAND.signOff}>
        <Actions>
          <Btn to="/products">Shop cashews</Btn>
          <Btn to="/to-box" ghost>Try a TO Box</Btn>
        </Actions>
      </Section>
    </PageShell>
  );
}
