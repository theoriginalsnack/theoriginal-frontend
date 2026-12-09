import { Link } from 'react-router';
import { usePageMeta } from '../usePageMeta';
import Nav from '../components/Nav';
import Hero from '../components/Hero';
import Products from '../components/Products';
import Footer from '../components/Footer';
import { Section, Btn, Actions, Small, Sloth, Prose } from '../components/content/Blocks';
import { useCatalog } from '../data/catalog';
import { useStoreSettings } from '../data/storeSettings';
import '../styles/home.css';

// Hero copy lives in index.html (static, painted before JS). Everything product-related below comes from the
// live catalog (Admin → Products); the "Why we made this" photo is uploaded in Admin → Settings.

const ORDER_STEPS = [
  { title: 'Pick a grade', body: 'Smaller W number, bigger cashew.' },
  { title: 'Pick a pack', body: '350 gm or 500 gm.' },
  { title: 'Check out', body: 'Add to cart and pay securely.' },
  { title: 'At your door', body: 'We pack it and send it to you.' },
];

/** "Pick your size": one picture tile per product in the catalog. */
function SizeTiles() {
  const { products, isLoading } = useCatalog();
  if (isLoading) return <div className="home-sizes home-sizes-loading" aria-busy="true" />;
  if (products.length === 0) return null;
  return (
    <ul className="home-sizes" role="list">
      {products.map((p) => (
        <li key={p.id}>
          <Link to={`/products/${p.id}`} className="home-size" data-tilt>
            <span className="home-size-img">
              <img src={p.image} alt={p.imageAlt || p.name} loading="lazy" decoding="async" />
            </span>
            <span className="home-size-name">{p.shortName}</span>
            {p.hook && <span className="home-size-hook">{p.hook}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** "How to order" as a flow chart: numbered nodes joined by arrows (row on desktop, column on phones). */
function OrderFlow() {
  return (
    <ol className="home-flow">
      {ORDER_STEPS.map((s, i) => (
        <li key={s.title} className="home-flow-node" style={{ ['--i' as string]: i }}>
          <span className="home-flow-num" aria-hidden="true">{i + 1}</span>
          <span className="home-flow-title">{s.title}</span>
          <span className="home-flow-body">{s.body}</span>
        </li>
      ))}
    </ol>
  );
}

export default function Home() {
  usePageMeta(
    'The Original | Real Palasa Cashews, Delivered to Your Door',
    'Pure Palasa cashews, one grade per pack, no broken pieces, premium packing. Order online. Delivery across India.',
  );
  const { images } = useStoreSettings();
  const whyImage = images.homeWhy;

  return (
    <>
      <Nav />
      <Hero />
      <main className="cp-page home-page">
        <Section id="why" eyebrow="Why we made this" title="We grew up with the real thing." tone="paper">
          <div className={whyImage ? 'home-why' : undefined}>
            <div>
              <Prose
                text={`Our founder grew up in Palasa. He knows how real Palasa cashew tastes, how it crunches and how it grows.

Then he saw what the market was selling. Mixed sizes. Broken pieces. Plain pouches that made a famous village look “local”.

So we fixed it. One grade in every pack. No broken pieces. Packaging that finally looks like the cashew inside.`}
              />
              <Actions><Btn to="/about" ghost>Read our story</Btn></Actions>
            </div>
            {whyImage && (
              <figure className="home-why-figure" data-parallax="0.08">
                <img src={whyImage} alt="The Original cashews from Palasa" loading="lazy" decoding="async" />
              </figure>
            )}
          </div>
        </Section>

        <Section
          id="sizes"
          eyebrow="Pick your size"
          title="Know your W."
          sub="The W number is the size of a whole cashew. Smaller number, bigger and pricier nut."
        >
          <SizeTiles />
          <Actions><Btn to="/cashew-school" ghost>Not sure which one? Read Cashew School</Btn></Actions>
        </Section>

        <Products />

        <Section eyebrow="How to order" title="Order in 30 seconds." tone="paper">
          <OrderFlow />
          <Actions><Btn to="/products">Shop now</Btn></Actions>
        </Section>

        <Section eyebrow="TO Coins" title="Eat. Earn. Repeat.">
          <p className="cp-lead">Every order earns you TO Coins. 1 coin is worth ₹1 on your next order.</p>
          <Small>Final rules shown at launch.</Small>
          <Actions><Btn to="/to-coins" ghost>See how TO Coins work</Btn></Actions>
        </Section>

        <Section title="Protein, the lazy way." tone="navy">
          {/* ponytail: sloth photo not supplied yet (alt: "Brown sloth holding a cashew"). */}
          <p className="cp-lead" data-parallax="0.06">
            The sloth is the laziest animal on earth. It still gets its energy from the source. Same idea here. Our
            cashews come from the place cashew actually grows. You just open the pack.
          </p>
          <Sloth>Cashew is a source of plant protein. 🦥</Sloth>
        </Section>
      </main>
      <Footer />
    </>
  );
}
