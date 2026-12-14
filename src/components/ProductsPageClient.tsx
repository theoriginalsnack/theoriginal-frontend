import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import Nav from './Nav';
import Footer from './Footer';
import PageLoader from './PageLoader';
import { useShop } from '../context/ShopContext';
import { useCatalog, fromOption } from '../data/catalog';
import { LAUNCH_OFFER } from '../content/site';
import { useStoreSettings, taxNote, deliveryNote } from '../data/storeSettings';
import CardMedia from './CardMedia';
import { inr } from '../lib/format';
import '../styles/product.css';

/** Shop page (website content doc section 3): one card per grade, "From ₹X (350 gm)", View. */
export default function ProductsPageClient() {
  const { products, isLoading } = useCatalog();
  const { cartCount, openCartDrawer } = useShop();
  const settings = useStoreSettings();
  // Gift boxes live on their own page; everything else is listed.
  const listing = useMemo(() => products.filter((p) => p.category !== 'gifting'), [products]);
  // Category tabs only appear once there is more than one category (e.g. when Chocolate cashews launch).
  const categories = useMemo(
    () => [...new Map(listing.map((p) => [p.category, p.categoryLabel])).entries()],
    [listing],
  );
  const [category, setCategory] = useState('all');
  const shown = category === 'all' ? listing : listing.filter((p) => p.category === category);

  if (isLoading) return <PageLoader label="Loading the shop…" />;

  return (
    <main className="shop-page">
      <Nav />

      <section className="shop-hero">
        <div className="shop-hero-inner">
          <h1 className="shop-hero-title">Shop the original.</h1>
          <p className="shop-hero-lead">Pick a grade. Pick a pack. Done.</p>
          <p className="shop-helper">
            New here? Smaller W number means a bigger cashew. Need help choosing? <Link to="/cashew-school">Read Cashew School.</Link>
          </p>
          {LAUNCH_OFFER.live && <p className="shop-offer-strip">{LAUNCH_OFFER.text}</p>}
        </div>
      </section>

      <section className="shop-grid-section">
        <div className="pdp-container">
          {categories.length > 1 && (
            <div className="shop-cat-chips" role="tablist" aria-label="Categories">
              {[['all', 'All'] as const, ...categories].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={category === id}
                  className={`shop-cat-chip ${category === id ? 'active' : ''}`}
                  onClick={() => setCategory(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {shown.length === 0 ? (
            <p className="shop-empty">Fresh stock is on its way. Packs will appear here very soon.</p>
          ) : (
            <div className="shop-grade-grid">
              {shown.map((p) => {
                const from = fromOption(p);
                const soldOut = p.options.length > 0 && p.options.every((o) => !o.inStock);
                return (
                  <article key={p.id} className="shop-grade-card" data-tilt>
                    <Link to={`/products/${p.id}`} className="shop-grade-media" tabIndex={-1} aria-hidden="true">
                      <CardMedia product={p} />
                    </Link>
                    <div className="shop-grade-body">
                      <h2 className="shop-grade-name">
                        <Link to={`/products/${p.id}`}>{p.shortName}</Link>
                      </h2>
                      {p.hook && <p className="shop-grade-hook">{p.hook}</p>}
                      {p.cardLine && p.cardLine !== p.hook && <p className="shop-grade-line">{p.cardLine}</p>}
                      <div className="shop-grade-foot">
                        {from && (
                          <span className="shop-grade-price">
                            From <strong>{inr(from.price)}</strong> <span>({from.size})</span>
                          </span>
                        )}
                        <Link to={`/products/${p.id}`} className="cp-btn cp-btn-primary shop-grade-view">
                          {soldOut ? 'Back soon' : 'View'}
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="cp-banner">
            <p>TO Box. Pick any 4 packs. Save 10% more.</p>
            <Link to="/to-box" className="cp-btn cp-btn-primary">Build my TO Box</Link>
          </div>

          <p className="shop-calc-link">
            Not sure how much to buy? <Link to="/pack-calculator">Try the Pack Calculator.</Link>
          </p>
          <p className="shop-price-note">{[taxNote(settings), deliveryNote(settings)].filter(Boolean).join(' · ')}</p>
        </div>
      </section>

      {cartCount > 0 && (
        <button type="button" className="floating-cart-btn" onClick={openCartDrawer} aria-label={`View bag, ${cartCount} items`}>
          <div className="cart-badge-count">{cartCount}</div>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="9" cy="21" r="1"></circle>
            <circle cx="20" cy="21" r="1"></circle>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
          </svg>
          <span>View bag</span>
        </button>
      )}

      <Footer />
    </main>
  );
}
