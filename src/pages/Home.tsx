import { usePageMeta } from '../usePageMeta';
import Nav from '../components/Nav';
import Hero from '../components/Hero';
import Products from '../components/Products';
import Footer from '../components/Footer';
import { Section, Tiles, Steps, Faq, Btn, Actions, Small, Sloth, Prose } from '../components/content/Blocks';
import { BRAND } from '../content/site';
import '../styles/home.css';

// Copy: website content doc, section 2 (Home page). Hero copy lives in index.html (static, painted before JS).

const TRUST = [
  { title: 'Palasa origin', body: 'Sourced from India’s cashew capital.' },
  { title: 'One grade per pack', body: 'No mixing of sizes.' },
  { title: 'No broken pieces', body: 'Whole grades stay whole.' },
  { title: 'No added colours or preservatives', body: 'Just cashews.' },
  { title: 'Always in stock', body: '6+ processing partners in the Palasa belt.' },
];

const GRADES = [
  { title: 'W180 · The big bite.', body: 'Our biggest whole cashew. Gifting and special days.', to: '/products/w180-jumbo-cashews' },
  { title: 'W240 · The everyday one.', body: 'Snack on it, cook with it. Does both well.', to: '/products/w240-medium-cashews' },
  { title: 'W320 · Small size, full cashew.', body: 'Daily use, curries and sweets.', to: '/products/w320-regular-cashews' },
  { title: '2 Splits · Made for blending.', body: 'Halves, sold as halves. Great for pastes and desserts.', to: '/products/2-splits-cashews' },
  { title: 'Skinny · Skin on. No hesitation.', body: 'The thin brown skin stays on.', to: '/products/skinny-cashews' },
];

const ORDER_STEPS = [
  { title: 'Pick a grade.' },
  { title: 'Pick a pack. 350 gm or 500 gm.' },
  { title: 'Add it to your cart and check out.' },
  { title: 'We pack it and send it to your door.' },
];

const QUICK_FAQS = [
  { q: 'Is it really Palasa?', a: 'Yes. Palasa is where we are from.' },
  { q: 'Will my pack have mixed sizes?', a: 'No. One grade per pack.' },
  { q: 'How do I order?', a: 'Pick a grade and pack, add to cart and check out.' },
];

export default function Home() {
  usePageMeta(
    'The Original | Real Palasa Cashews, Delivered to Your Door',
    'Pure Palasa cashews in W180, W240, W320, Splits and Skinny. One grade per pack, no broken pieces, premium packing. Order online. Delivery across India.',
  );
  return (
    <>
      <Nav />
      <Hero />
      <main className="cp-page home-page">
        <section className="home-trust" aria-label="Why The Original">
          <div className="cp-wrap">
            <Tiles items={TRUST} cols={5} />
          </div>
        </section>

        <Section id="why" eyebrow="Why we made this" title="We grew up with the real thing." tone="paper">
          <Prose
            text={`Our founder grew up in Palasa. He knows how real Palasa cashew tastes, how it crunches and how it grows.

Then he saw what the market was selling. Mixed sizes. Broken pieces. Plain pouches that made a famous village look “local”.

So we fixed it. One grade in every pack. No broken pieces. Packaging that finally looks like the cashew inside.`}
          />
          <Actions><Btn to="/about" ghost>Read our story</Btn></Actions>
        </Section>

        <Section
          id="sizes"
          eyebrow="Pick your size"
          title="Know your W."
          sub="The W number is the size of a whole cashew. Smaller number, bigger and pricier nut."
        >
          {/* ponytail: grade-size image (page 1 of Cashew_Grades_Size_Reference.pdf) not supplied yet; add it here
              when it is, alt text "W180, W240, W320, Skinny and Splits cashews shown in relative size". */}
          <Tiles items={GRADES} cols={5} />
          <Actions><Btn to="/cashew-school" ghost>Not sure which one? Read Cashew School</Btn></Actions>
        </Section>

        <Products />

        <Section eyebrow="How to order" title="Order in 30 seconds." tone="paper">
          <Steps items={ORDER_STEPS} />
          <Actions><Btn to="/products">Shop now</Btn></Actions>
        </Section>

        <div className="home-duo">
          <Section eyebrow="TO Box" title="Pick any 4. Save 10% more." tone="navy">
            <p className="cp-lead">Mix any grades and sizes. Your TO Box gets 10% additional off, automatically.</p>
            <Actions><Btn to="/to-box">Build my TO Box</Btn></Actions>
          </Section>
          <Section eyebrow="Pack Calculator" title="How much cashew does your home need?">
            <p className="cp-lead">Tell us who is eating and how much. We plan the grade and packs, with protein and energy per day.</p>
            <Actions><Btn to="/pack-calculator">Plan my packs</Btn></Actions>
          </Section>
        </div>

        <Section eyebrow="TO Coins" title="Eat. Earn. Repeat." tone="paper">
          <p className="cp-lead">Every order earns you TO Coins. 1 coin is worth ₹1 on your next order.</p>
          <Small>Final rules shown at launch.</Small>
          <Actions><Btn to="/to-coins" ghost>See how TO Coins work</Btn></Actions>
        </Section>

        <Section title="Protein, the lazy way." tone="navy">
          {/* ponytail: sloth photo not supplied yet (alt: "Brown sloth holding a cashew"). */}
          <p className="cp-lead">
            The sloth is the laziest animal on earth. It still gets its energy from the source. Same idea here. Our
            cashews come from the place cashew actually grows. You just open the pack.
          </p>
          <Sloth>Cashew is a source of plant protein. 🦥</Sloth>
        </Section>

        <Section eyebrow="Coming soon" title="Chocolate cashews are on the way.">
          <p className="cp-lead">
            Chocolate cashews made with pure Palasa cashews. Not generic, not imported. The first of their kind. More
            dry fruits are coming after that.
          </p>
          <Actions><Btn href={BRAND.whatsapp('Tell me when chocolate cashews are live')}>Tell me when it’s live</Btn></Actions>
        </Section>

        <Section eyebrow="Bulk orders" title="Shelves, hampers and kitchens." tone="paper">
          <p className="cp-lead">
            Retailers, event planners, gifting teams and food businesses. Talk to us, get a sample, and stock the original.
          </p>
          <Actions><Btn to="/bulk-orders" ghost>See bulk orders</Btn></Actions>
        </Section>

        <Section eyebrow="Quick answers" title="Questions, answered.">
          <Faq items={QUICK_FAQS} />
          <Actions><Btn to="/faq" ghost>All questions</Btn></Actions>
        </Section>

        <Section title="Stop searching. Find the original." tone="navy">
          <Actions>
            <Btn to="/products">Shop cashews</Btn>
            <Btn to="/cashew-school" ghost>Know your sizes</Btn>
          </Actions>
        </Section>
      </main>
      <Footer />
    </>
  );
}
