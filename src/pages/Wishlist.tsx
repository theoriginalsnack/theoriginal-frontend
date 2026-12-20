import { Link } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import PageLoader from '../components/PageLoader';
import { useCatalog, allOptions } from '../data/catalog';
import { useWishlist } from '../data/account';
import { useShop } from '../context/ShopContext';
import Was from '../components/Was';
import { inr } from '../lib/format';
import { usePageMeta } from '../usePageMeta';

export default function WishlistPage() {
  usePageMeta('Your wishlist');
  const { products, isLoading } = useCatalog();
  const wishlist = useWishlist();
  const { addToCart } = useShop();

  if (isLoading || wishlist.isLoading) return <PageLoader label="Loading your wishlist…" />;

  const saved = products.flatMap((p) =>
    allOptions(p)
      .filter((o) => wishlist.has(o.variantId))
      .map((o) => ({ product: p, option: o, grade: Object.entries(p.gradeOptions ?? {}).find(([, os]) => os.includes(o))?.[0] })),
  );

  return (
    <>
      <Nav />
      <main className="wishlist-page">
        <header className="wishlist-header">
          <h1>Your wishlist</h1>
          <p>{saved.length === 0 ? 'Nothing saved yet.' : `${saved.length} saved ${saved.length === 1 ? 'pack' : 'packs'}`}</p>
        </header>
        {saved.length === 0 ? (
          <div className="profile-empty">
            <p className="profile-empty-text">Tap the heart on any product to save it here.</p>
            <Link to="/products" className="btn-primary">Browse products</Link>
          </div>
        ) : (
          <ul className="wishlist-grid">
            {saved.map(({ product, option, grade }) => (
              <li key={option.variantId} className="wishlist-card">
                <Link to={`/products/${product.id}`} className="wishlist-card-media">
                  <img src={product.image} alt={product.name} loading="lazy" />
                </Link>
                <div className="wishlist-card-body">
                  <Link to={`/products/${product.id}`} className="wishlist-card-name">{product.name}</Link>
                  <span className="wishlist-card-size">{[grade, option.size].filter(Boolean).join(' · ')}</span>
                  <span className="wishlist-card-price">{inr(option.price)} <Was price={option.price} mrp={option.mrp} /></span>
                  <div className="form-actions">
                    <button type="button" className="btn-primary" disabled={!option.inStock} onClick={() => void addToCart(option.variantId, 1)}>
                      {option.inStock ? 'Add to bag' : 'Out of stock'}
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => void wishlist.toggle(option.variantId)}>Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
