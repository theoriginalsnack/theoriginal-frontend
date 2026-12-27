import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import { useCatalog, type Product } from '../data/catalog';
import { maxPacks } from '../lib/cartLimits';
import ProductCard from './ProductCard';
import Was from './Was';
import { soldByWeight } from '../data/boxProducts';
import { useWishlist } from '../data/account';
import PackPlanner from './PackPlanner';
import ProductReviews from './ProductReviews';
import { Faq } from './content/Blocks';
import { usePageMeta } from '../usePageMeta';
import { useShop } from '../context/ShopContext';
import { useStoreSettings, taxNote, deliveryNote } from '../data/storeSettings';
import { BRAND } from '../content/site';
import '../styles/product.css';

// Clean Real SVG Vector Icons (Eliminating AI-generated / emoji look)
// Authentic FSSAI Food Safety Insignia
function FssaiOfficialBadge({ licNo }: { licNo: string }) {
  return (
    <div className="fssai-official-badge" title={`FSSAI Central Food Safety License #${licNo}`}>
      <div className="fssai-symbol-wrap">
        <svg className="fssai-svg-mark" viewBox="0 0 110 32" height="22" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Dynamic Tricolor Swooshes representing FSSAI */}
          <path d="M14 20 C14 11, 28 6, 44 8 C52 9, 58 12, 62 16" stroke="#E65100" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M28 23 C38 23, 52 17, 62 9 C68 6, 76 6, 82 8" stroke="#2E7D32" strokeWidth="2.8" strokeLinecap="round" />
          {/* Official bold italic lowercase fssai typography */}
          <text x="3" y="27" fontFamily="'Trebuchet MS', 'Segoe UI', Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="23" fill="#0C2340" letterSpacing="-0.8">fssai</text>
        </svg>
      </div>
      <div className="fssai-lic-col">
        <span className="fssai-tag-label">Govt. Registered</span>
        <span className="fssai-lic-code">Lic. #{licNo}</span>
      </div>
    </div>
  );
}


export default function ProductDetailClient({ product }: { product: Product }) {
  const settings = useStoreSettings();
  // Product rows from Admin → Products, then the store-wide rows (same on every product).
  const details: [string, string][] = [
    ...product.details.map((d): [string, string] => [d.label, d.value]),
    ['Packed by', `${BRAND.address}. FSSAI Lic. No. ${product.fssai || BRAND.fssai}.`],
    ['TO Box', 'Pick any 4 packs and get 10% additional off.'],
    ['Price', [taxNote(settings), deliveryNote(settings)].filter(Boolean).join('. ')],
  ];
  const gallery = product.gallery.length > 0 ? product.gallery : [product.image];
  const [activeIdx, setActiveIdx] = useState(0);
  // Gallery slide 4 is the "best for" slide; its caption doubles as alt text.
  const altFor = (i: number) => (i === 3 && product.bestForSlide ? product.bestForSlide : product.imageAlt);

  const [selectedCustomGrade, setSelectedCustomGrade] = useState<string | null>(product.customGrades?.[0] ?? null);
  const activeOptions = useMemo(
    () => (product.hasGradeCustomization && selectedCustomGrade ? product.gradeOptions?.[selectedCustomGrade] ?? product.options : product.options),
    [product, selectedCustomGrade],
  );
  // 500 gm is selected first (doc 4); fall back to the first pack.
  const defaultIdx = Math.max(0, activeOptions.findIndex((o) => /^500\s*g/i.test(o.size)));
  const [selectedOptIdx, setSelectedOptIdx] = useState(defaultIdx);
  const [quantity, setQuantity] = useState(1);
  const currentOpt = activeOptions[selectedOptIdx] ?? activeOptions[0];

  const { addToCart, guardOrder } = useShop();
  const navigate = useNavigate();
  const { products } = useCatalog();
  const wishlist = useWishlist();
  const [toastMessage, setToastMessage] = useState('');
  const others = useMemo(() => products.filter((p) => p.id !== product.id && p.category !== 'gifting'), [products, product.id]);

  usePageMeta(product.seoTitle, product.seoDescription);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3200);
  };

  const handleAddToCart = async () => {
    if (!(await addToCart(currentOpt.variantId, quantity))) return;
    showToast('Added. Nice pick.');
  };

  const handleBuyNow = async () => {
    if (!guardOrder()) return;
    if (await addToCart(currentOpt.variantId, quantity, false)) navigate('/checkout');
  };

  const inWishlist = wishlist.has(currentOpt.variantId);
  const toggleWishlist = async () => {
    await wishlist.toggle(currentOpt.variantId);
    showToast(inWishlist ? 'Removed from your wishlist' : 'Saved to your wishlist');
  };

  return (
    <div className="pdp-page">
      {toastMessage && (
        <div className="shop-toast" role="status">
          <span>{toastMessage}</span>
        </div>
      )}

      <nav className="pdp-breadcrumb-wrap" aria-label="Breadcrumb">
        <div className="pdp-container pdp-breadcrumb-inner">
          <Link to="/" className="pdp-breadcrumb-link">Home</Link>
          <span className="pdp-breadcrumb-sep">/</span>
          <Link to="/products" className="pdp-breadcrumb-link">Shop</Link>
          <span className="pdp-breadcrumb-sep">/</span>
          <span className="pdp-breadcrumb-current">{product.name}</span>
        </div>
      </nav>

      <section className="pdp-hero-section">
        <div className="pdp-container pdp-hero-grid">
          <div className="pdp-gallery-wrap">
            <div className="pdp-main-image-box">
              <img
                src={gallery[activeIdx] ?? gallery[0]}
                alt={altFor(activeIdx)}
                width={1178}
                height={1280}
                className="pdp-main-img"
                fetchPriority="high"
              />
              {product.badge && <span className="pdp-badge">{product.badge}</span>}
            </div>
            {gallery.length > 1 && (
              <div className="pdp-thumbnails-strip" aria-label="Product images">
                {gallery.map((imgSrc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`pdp-thumb-btn ${activeIdx === idx ? 'active' : ''}`}
                    onClick={() => setActiveIdx(idx)}
                    aria-label={`View image ${idx + 1}`}
                    aria-pressed={activeIdx === idx}
                  >
                    <img loading="lazy" decoding="async" src={imgSrc} alt="" className="pdp-thumb-img" />
                  </button>
                ))}
              </div>
            )}
            <div className="pdp-guarantee-ribbon">
              <div className="guarantee-item fssai-guarantee">
                <FssaiOfficialBadge licNo={product.fssai || BRAND.fssai} />
              </div>
              {product.origin && (
                <div className="guarantee-item">
                  <span className="guarantee-text">{product.origin}</span>
                </div>
              )}
            </div>
          </div>

          <div className="pdp-info-wrap" id="pdp-buy-box">
            <h1 className="pdp-product-title">{product.name}</h1>
            {product.hook && <p className="pdp-tagline">{product.hook}</p>}
            {product.desc && <p className="pdp-short-desc">{product.desc}</p>}

            {product.reviewCount > 0 && (
              <div className="pdp-rating-row">
                <div className="pdp-stars" aria-hidden="true">{'★'.repeat(Math.round(product.rating))}</div>
                <span className="pdp-rating-num">{product.rating.toFixed(1)}</span>
                <span className="pdp-rating-sep">·</span>
                <a href="#reviews" className="pdp-reviews-count-link">
                  {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
                </a>
              </div>
            )}

            <div className="pdp-price-box">
              <div className="pdp-price-line">
                <span className="pdp-current-price">₹{currentOpt.price}</span>
                <Was price={currentOpt.price} mrp={currentOpt.mrp} />
              </div>
              <span className="pdp-tax-note">{[taxNote(settings), deliveryNote(settings)].filter(Boolean).join(' · ')}</span>
            </div>

            {product.hasGradeCustomization && product.customGrades && (
              <div className="pdp-custom-grade-section">
                <span className="pdp-section-label">Grade</span>
                <div className="pdp-grade-pills">
                  {product.customGrades.map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`pdp-grade-btn ${selectedCustomGrade === g ? 'active' : ''}`}
                      aria-pressed={selectedCustomGrade === g}
                      onClick={() => { setSelectedCustomGrade(g); setSelectedOptIdx(0); }}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pdp-size-section">
              <div className="pdp-size-header">
                <span className="pdp-section-label">Pack size</span>
              </div>
              <div className="pdp-size-pills">
                {activeOptions.map((opt, idx) => (
                  <button
                    key={opt.size}
                    type="button"
                    className={`pdp-size-btn ${selectedOptIdx === idx ? 'active' : ''}`}
                    aria-pressed={selectedOptIdx === idx}
                    onClick={() => {
                      setSelectedOptIdx(idx);
                      // A quantity picked for one size may be more than the next size has.
                      setQuantity((q) => Math.max(1, Math.min(q, maxPacks(opt))));
                    }}
                  >
                    <span className="size-btn-weight">{opt.size}</span>
                    <span className="size-btn-price">₹{opt.price}<Was price={opt.price} mrp={opt.mrp} /></span>
                  </button>
                ))}
              </div>
            </div>

            <p className={`product-stock-note ${currentOpt.inStock ? '' : 'is-out'}`}>
              {!currentOpt.inStock ? 'Back soon.' : currentOpt.available > 0 && currentOpt.available < 10 ? `Only ${currentOpt.available} left` : 'In stock'}
            </p>

            <div className="pdp-actions-row">
              <div className="pdp-qty-stepper">
                <button type="button" className="qty-btn" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
                <span className="qty-value" aria-live="polite">{quantity}</span>
                <button type="button" className="qty-btn" onClick={() => setQuantity((q) => Math.max(1, Math.min(q + 1, maxPacks(currentOpt))))} aria-label="Increase quantity">+</button>
              </div>
              <button type="button" className="btn-pdp-cart" onClick={handleAddToCart} disabled={!currentOpt.inStock}>
                <span>Add to cart</span>
              </button>
              <button type="button" className="btn-pdp-buy" onClick={handleBuyNow} disabled={!currentOpt.inStock}>
                <span>Buy now</span>
              </button>
              <button
                type="button"
                className={`btn-pdp-wishlist ${inWishlist ? 'is-active' : ''}`}
                onClick={toggleWishlist}
                aria-pressed={inWishlist}
                aria-label={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
              >
                {inWishlist ? 'Saved' : 'Save'}
              </button>
            </div>

            <div className="cp-ask pdp-box-hint">
              <span>Pick any 4 packs and save 10% more.</span>
              <Link to="/to-box" className="cp-btn cp-btn-line">Build a TO Box</Link>
            </div>
          </div>
        </div>
      </section>

      {soldByWeight([product]).length > 0 && (
        <section className="pdp-planner" id="pack-calculator" aria-label="Pack calculator">
          <div className="pdp-container"><PackPlanner only={product} /></div>
        </section>
      )}

      {(product.whyHeading || product.whyBody || product.bestFor.length > 0) && (
        <section className="pdp-story">
          <div className="pdp-container pdp-story-grid">
            <div>
              {product.whyHeading && <h2 className="pdp-h2">{product.whyHeading}</h2>}
              {product.whyBody && <p className="pdp-story-body">{product.whyBody}</p>}
              {product.slothLine && <p className="pdp-sloth">{product.slothLine}</p>}
            </div>
            {product.bestFor.length > 0 && (
              <div className="pdp-bestfor">
                <h3 className="pdp-h3">Best for</h3>
                <ul>{product.bestFor.map((b) => <li key={b}>{b}</li>)}</ul>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="pdp-details">
        <div className="pdp-container">
          <details className="pdp-details-box">
            <summary>Details</summary>
            <dl className="pdp-details-list">
              {details.map(([k, v]) => (
                <div key={k} className="pdp-details-row">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </details>

          {product.faqs.length > 0 && (
            <div className="pdp-faqs">
              <h2 className="pdp-h2">Questions</h2>
              <Faq items={product.faqs} />
            </div>
          )}
        </div>
      </section>

      <ProductReviews product={product} variantId={currentOpt.variantId} />

      {others.length > 0 && (
        <section className="pdp-others">
          <div className="pdp-container">
            <h2 className="pdp-h2">Try another size.</h2>
            <div className="pc-grid pdp-others-grid">
              {others.map((item) => <ProductCard key={item.id} product={item} />)}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
