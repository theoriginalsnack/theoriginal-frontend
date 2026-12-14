import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useShop } from '../context/ShopContext';
import { useCatalog, type Product } from '../data/catalog';
import { useStoreSettings, taxNote, deliveryNote } from '../data/storeSettings';
import CardMedia from './CardMedia';

// Homepage shows the first few published products (order and content come from Admin → Products).
const FEATURED_COUNT = 3;

export default function Products() {
  const [selectedSizes, setSelectedSizes] = useState<Record<number, number>>({ 0: 0, 1: 0, 2: 0 });
  const [toast, setToast] = useState('');
  const { addToCart, guardOrder } = useShop();
  const navigate = useNavigate();
  const { products } = useCatalog();
  const settings = useStoreSettings();
  const featuredProducts = products.filter((p) => p.options.length > 0).slice(0, FEATURED_COUNT);

  const handleSizeSelect = (cardIdx: number, optIdx: number) => {
    setSelectedSizes((prev) => ({ ...prev, [cardIdx]: optIdx }));
  };

  const handleAddToCart = async (product: Product, cardIdx: number) => {
    const opt = product.options[selectedSizes[cardIdx] ?? 0];
    if (!(await addToCart(opt.variantId, 1))) return;
    setToast(`Added. Nice pick. ${product.name} (${opt.size})`);
    setTimeout(() => setToast(''), 3000);
  };

  const handleBuyNow = async (product: Product, cardIdx: number) => {
    if (!guardOrder()) return;
    const opt = product.options[selectedSizes[cardIdx] ?? 0];
    if (await addToCart(opt.variantId, 1, false)) navigate('/checkout');
  };

  // Nothing to feature yet (empty catalog): don't render an empty section.
  if (featuredProducts.length === 0) return null;

  return (
    <section className="section products" id="products">
      {/* Top-right decorative cashew bowl visual */}
      <div className="products-corner-cashews" data-parallax="0.06" aria-hidden="true">
        <img
          src="/assets/cashew-bowl-corner.webp"
          alt=""
          className="corner-cashews-img"
          width={860}
          height={668}
          loading="lazy"
        />
      </div>

      {/* ponytail: no section-reveal here: this renders after the catalog loads, after the reveal scan ran. */}
      <div className="section-inner">
        {/* Section Header */}
        <div className="products-showcase-header">
          <div className="products-header-content">
            <span className="products-eyebrow">ONE GRADE PER PACK</span>
            <h2 className="section-title products-main-title">
              Shop the original.
            </h2>
            <p className="products-header-sub">
              Pick a grade. Pick a pack. Done.
            </p>
          </div>

        </div>

        {/* Products Grid */}
        <div className="products-grid">
          {featuredProducts.map((p, cardIdx) => {
            const activeOptIdx = selectedSizes[cardIdx] ?? 0;
            const activeOpt = p.options[activeOptIdx];

            return (
              <article key={p.name} className="product-card" style={{ ['--i' as string]: cardIdx }} data-tilt>
                <Link
                  to={`/products/${p.id}`}
                  className="product-image-link"
                  aria-label={`View details for ${p.name}`}
                >
                  <div className="product-image-wrap">
                    {(p.gradeKey || p.grade) && (
                      <span className="product-grade-badge">
                        {(p.gradeKey || p.grade).split(/[·•|]/)[0].trim().toUpperCase()}
                      </span>
                    )}
                    <CardMedia product={p} />
                  </div>
                </Link>

                <div className="product-info">
                  <h3 className="product-title">
                    <Link to={`/products/${p.id}`} className="product-title-link">
                      {p.name}
                    </Link>
                  </h3>
                  <p className="product-description">{p.desc}</p>

                  <div className="product-price-row">
                    <div className="price-stack">
                      <span className="current-price">₹{activeOpt.price}</span>
                      {activeOpt.mrp > activeOpt.price && <span className="mrp-price">₹{activeOpt.mrp}</span>}
                    </div>
                    <span className="tax-inclusive-tag">{taxNote(settings)}</span>
                  </div>

                  <div className="product-size-selector">
                    <span className="size-selector-label">Choose Size:</span>
                    <div className="size-pills">
                      {p.options.map((opt, optIdx) => (
                        <button
                          key={opt.size}
                          type="button"
                          className={`size-pill ${activeOptIdx === optIdx ? 'active' : ''}`}
                          onClick={() => handleSizeSelect(cardIdx, optIdx)}
                        >
                          {opt.size}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className={`product-stock-note ${activeOpt.inStock ? '' : 'is-out'}`}>
                    {activeOpt.inStock ? 'In stock' : 'Back soon'}
                  </p>

                  <div className="product-actions-grid">
                    <button
                      type="button"
                      className="btn-add-to-cart"
                      onClick={() => handleAddToCart(p, cardIdx)}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="9" cy="21" r="1"></circle>
                        <circle cx="20" cy="21" r="1"></circle>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                      </svg>
                      <span>Add to cart</span>
                    </button>

                    <button
                      type="button"
                      className="btn-buy-now"
                      onClick={() => handleBuyNow(p, cardIdx)}
                    >
                      <span>Buy now</span>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                        <polyline points="12 5 19 12 12 19"></polyline>
                      </svg>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="products-footer-cta">
          {deliveryNote(settings) && <p className="products-footer-note">{deliveryNote(settings)}</p>}
          <Link to="/products" className="btn-primary products-view-all" data-magnetic>
            See all products
          </Link>
        </div>
      </div>

      {toast && (
        <div className="shop-toast" role="status">
          <span className="toast-check">✓</span>
          <span>{toast}</span>
        </div>
      )}
    </section>
  );
}
