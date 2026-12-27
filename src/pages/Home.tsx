import { usePageMeta } from '../usePageMeta';
import Nav from '../components/Nav';
import Hero from '../components/Hero';
import KnowYourSizes from '../components/KnowYourSizes';
import OurGrades from '../components/OurGrades';
import Products from '../components/Products';
import ToCoinsSection from '../components/ToCoinsSection';
import TOBox from '../components/TOBox';
import PackPlanner from '../components/PackPlanner';
import Footer from '../components/Footer';
import ScrollText from '../components/ScrollText';
import PalasaOriginMap from '../components/PalasaOriginMap';
import { Section, Btn, Actions, Sloth } from '../components/content/Blocks';
import '../styles/home.css';

// Hero copy lives in index.html (static, painted before JS). Everything product-related below comes from the
// live catalog (Admin → Products); the "Why we made this" photo is uploaded in Admin → Settings.

export default function Home() {
  usePageMeta(
    'The Original | Real Palasa Cashews, Delivered to Your Door',
    'Pure Palasa cashews, one grade per pack, no broken pieces, premium packing. Order online. Delivery across India.',
  );

  return (
    <>
      <Nav />
      <Hero />
      <main className="cp-page home-page">
        <Section id="why" tone="paper">
          <div className="home-why">
            <div className="home-why-copy">
              <p className="cp-eyebrow">Why we made this</p>
              <ScrollText
                heading="We grew up with the real thing."
                text={`Our founder grew up in Palasa. He knows how real Palasa cashew tastes, how it crunches and how it grows.

Then he saw what the market was selling. Mixed sizes. Broken pieces. Plain pouches that made a famous village look “local”.

So we fixed it. One grade in every pack. No broken pieces. Packaging that finally looks like the cashew inside.`}
              />
              <Actions><Btn to="/about" ghost>Read our story</Btn></Actions>
            </div>
            <PalasaOriginMap />
          </div>
        </Section>

        <KnowYourSizes />

        <OurGrades />

        <Products />

        <ToCoinsSection />

        <TOBox />

        <section id="pack-calculator" className="home-pack" aria-label="Pack calculator">
          <PackPlanner embedded />
        </section>

        <Section title="Protein, the lazy way." tone="navy">
          {/* ponytail: sloth photo not supplied yet (alt: "Brown sloth holding a cashew"). */}
          <p className="cp-lead" data-parallax="0.06">
            The sloth is the laziest animal on earth. It still gets its energy from the source. Same idea here. Our
            cashews come from the place cashew actually grows. You just open the pack.
          </p>
          <Sloth>Cashew is a source of plant protein.</Sloth>
        </Section>
      </main>
      <Footer />
    </>
  );
}
