import { Link } from 'react-router';
import { useCatalog } from '../data/catalog';
import { useStoreSettings } from '../data/storeSettings';
import ProductCard from './ProductCard';
import '../styles/shop-original.css';

// Homepage shows the first few published products (order and content come from Admin → Products).
const FEATURED_COUNT = 5;

export default function Products() {
  const { products } = useCatalog();
  const { freeShippingAbove } = useStoreSettings();
  const featured = products.filter((p) => p.options.length > 0).slice(0, FEATURED_COUNT);

  // Nothing to feature yet (empty catalog): don't render an empty section.
  if (featured.length === 0) return null;

  return (
    <section className="so" id="products" aria-labelledby="so-title">
      <div className="so-inner">
        <header className="so-head">
          <div>
            <h2 className="so-title" id="so-title">Shop the original.</h2>
            <p className="so-sub">Pick a grade. Pick a pack. Done.</p>
          </div>
          <Link to="/products" className="cp-btn cp-btn-primary so-all">See all products</Link>
        </header>
        <ul className="pc-grid so-grid">
          {featured.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
        </ul>
        {freeShippingAbove > 0 && (
          <p className="so-free">
            <span aria-hidden="true">🚚</span> Free delivery on orders above <strong>₹{freeShippingAbove.toLocaleString('en-IN')}</strong>
          </p>
        )}
      </div>
    </section>
  );
}
