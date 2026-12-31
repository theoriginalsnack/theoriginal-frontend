import { inr } from '../lib/format';
import Was from './Was';
import { BoxTaxRows, BoxNudge, GstIncludedNote, FreeDeliveryNudge, deliveryLabel } from './BoxTaxRows';
import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { useShop } from '../context/ShopContext';
import { useCatalog } from '../data/catalog';
import { TO_BOX_RATE, TO_BOX_SIZE } from '../lib/toBox';
import '../styles/cart-drawer.css';

export default function GlobalCartDrawer() {
  const {
    cart,
    cartCount,
    cartTotal,
    discount,
    payable,
    freeDelivery,
    removeFromCart,
    updateCartQty,
    addToCart,
    isCartDrawerOpen,
    closeCartDrawer,
  } = useShop();

  const { products } = useCatalog();
  const [selectedCardSizes, setSelectedCardSizes] = useState<Record<string, number>>({});

  // Close drawer on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCartDrawerOpen) {
        closeCartDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartDrawerOpen, closeCartDrawer]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isCartDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCartDrawerOpen]);

  if (!isCartDrawerOpen) return null;

  // Filter out products already in cart for recommendations
  const cartProductIds = new Set(cart.map((c) => c.productId));
  const candidates = products.filter((p) => !cartProductIds.has(p.id));
  const recommendedProducts = candidates.length > 0 ? candidates : products;

  return (
    <div className="cd-overlay" onClick={closeCartDrawer} role="dialog" aria-modal="true" aria-label="Your bag">
      <aside className="cd-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cd-head">
          <h2 className="cd-title">
            Your bag
            {cartCount > 0 && <span>{cartCount} {cartCount === 1 ? 'pack' : 'packs'}</span>}
          </h2>
          <button type="button" className="cd-close" onClick={closeCartDrawer}>Close</button>
        </div>

        <div className="cd-scroll">
          {cart.length === 0 ? (
            <div className="cd-empty">
              <img src="/know-sizes/cashew_w180.webp" alt="" loading="lazy" decoding="async" style={{ width: 74 }} />
              <h3>Nothing here yet.</h3>
              <p>Pick a pack and it will show up here.</p>
              <Link to="/products" onClick={closeCartDrawer} className="cp-btn cp-btn-primary">Shop cashews</Link>
            </div>
          ) : (
            <ul className="cd-items">
              {cart.map((item) => (
                <li key={item.variantId} className="cd-item">
                  <div className="cd-item-photo">
                    <img loading="lazy" decoding="async" src={item.image} alt={item.name} />
                  </div>
                  <div>
                    <div className="cd-item-top">
                      <span>{item.name}</span>
                      <strong>{inr(item.price * item.quantity)}</strong>
                    </div>
                    <p className="cd-item-meta">{item.size} · {inr(item.price)} each <Was price={item.price} mrp={item.mrp} /></p>
                    <div className="cd-item-row">
                      <div className="cd-stepper">
                        <button
                          type="button"
                          onClick={() => (item.quantity === 1 ? removeFromCart(item.variantId) : updateCartQty(item.variantId, item.quantity - 1))}
                          aria-label={`One less ${item.name}`}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button type="button" onClick={() => updateCartQty(item.variantId, item.quantity + 1)} aria-label={`One more ${item.name}`}>
                          +
                        </button>
                      </div>
                      <button type="button" className="cd-remove" onClick={() => removeFromCart(item.variantId)} aria-label={`Remove ${item.name}`}>
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="cd-side">
            <h3 className="cd-side-title">You may also like</h3>
            <ul className="cd-cards">
              {recommendedProducts.map((prod) => {
                const sizeIdx = selectedCardSizes[prod.id] ?? 0;
                const opt = prod.options[sizeIdx] ?? prod.options[0];
                if (!opt) return null;
                return (
                  <li key={prod.id} className="cd-card">
                    <Link to={`/products/${prod.id}`} onClick={closeCartDrawer} className="cd-card-photo">
                      <img loading="lazy" decoding="async" src={prod.image} alt={prod.name} />
                    </Link>
                    <p className="cd-card-name">{prod.name}</p>
                    <p className="cd-card-price">{inr(opt.price)} <Was price={opt.price} mrp={opt.mrp} /></p>
                    <div className="cd-sizes">
                      {prod.options.map((o, i) => (
                        <button
                          key={o.variantId}
                          type="button"
                          aria-pressed={i === sizeIdx}
                          onClick={() => setSelectedCardSizes((prev) => ({ ...prev, [prod.id]: i }))}
                        >
                          {o.size}
                        </button>
                      ))}
                    </div>
                    <button type="button" className="cd-add" disabled={!opt.inStock} onClick={() => void addToCart(opt.variantId, 1)} aria-label={`Add ${prod.name}, ${opt.size}`}>
                      {opt.inStock ? 'Add' : 'Sold out'}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="cd-box">
              <p>Any {TO_BOX_SIZE} packs in a box, {Math.round(TO_BOX_RATE * 100)}% off.</p>
              <Link to="/to-box" onClick={closeCartDrawer} className="cp-btn">Build a TO Box</Link>
            </div>
          </div>
        </div>

        {cart.length > 0 && (
          <div className="cd-foot">
            <div className="cd-row"><span>Subtotal</span><span>{inr(cartTotal)}</span></div>
            {discount > 0 && <div className="cd-row"><span>Coupon discount</span><span>−{inr(discount)}</span></div>}
            <BoxTaxRows rowClass="cd-row" />
            <div className="cd-row"><span>Delivery</span><span>{deliveryLabel(freeDelivery)}</span></div>
            <div className="cd-row total"><span>Total</span><span>{inr(payable)}</span></div>
            <GstIncludedNote />
            <BoxNudge />
            <FreeDeliveryNudge />
            <div className="cd-actions">
              <button type="button" onClick={closeCartDrawer} className="cp-btn cp-btn-line">Keep shopping</button>
              <Link to="/checkout" onClick={closeCartDrawer} className="cp-btn cp-btn-primary">Checkout · {inr(payable)}</Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
