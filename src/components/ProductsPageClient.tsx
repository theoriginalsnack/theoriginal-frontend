import { useState, useMemo } from 'react';
import { Link } from 'react-router';
import Nav from './Nav';
import Footer from './Footer';
import PageLoader from './PageLoader';
import ShopUnavailable from './ShopUnavailable';
import { useShop } from '../context/ShopContext';
import { useCatalog } from '../data/catalog';
import { LAUNCH_OFFER } from '../content/site';
import { useStoreSettings, deliveryNote } from '../data/storeSettings';
import ProductCard from './ProductCard';
import '../styles/product.css';
import '../styles/shop-original.css'; // so-grid: five smaller cards in a row, as on the homepage

/** Shop page (website content doc section 3): one ready-to-buy card per grade, with the TO Box below. */
export default function ProductsPageClient() {
  const { products, isLoading, unavailable, retry } = useCatalog();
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
  if (unavailable) return <ShopUnavailable onRetry={retry} />;

  return (
    <main className="shop-page">
      <Nav />

      <section className="shop-hero">
        <div className="shop-hero-inner">
          <h1 className="shop-hero-title">Shop the original.</h1>
          <p className="shop-hero-lead">Pick a grade. Pick a pack. Done.</p>
          <p className="shop-helper">
            New here? Smaller W number means a bigger cashew.
          </p>
          <div className="cp-ask shop-ask">
            <span>Need help choosing?</span>
            <Link to="/cashew-school" className="cp-btn cp-btn-primary">Read Cashew School</Link>
          </div>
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
            <div className="pc-grid so-grid">
              {shown.map((p) => <ProductCard key={p.id} product={p} as="h2" />)}
            </div>
          )}

          <div className="pc-box">
            <div>
              <h2>Pick any 4. Save 10% more.</h2>
              <p>Mix grades and sizes in one TO Box.</p>
            </div>
            <Link to="/to-box">Build my TO Box</Link>
          </div>

          <div className="cp-ask shop-ask">
            <span>Not sure how much to buy?</span>
            <Link to="/pack-calculator" className="cp-btn cp-btn-primary">Try the Pack Calculator</Link>
          </div>
          <p className="shop-price-note">{deliveryNote(settings)}</p>
        </div>
      </section>

      {cartCount > 0 && (
        <button type="button" className="floating-cart-btn" onClick={openCartDrawer} aria-label={`View bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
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
