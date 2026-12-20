import { useState } from 'react';
import { Link } from 'react-router';
import { useShop } from '../context/ShopContext';
import type { Product } from '../data/catalog';
import { inr } from '../lib/format';
import CardMedia from './CardMedia';
import Was from './Was';
import '../styles/product-card.css';

/** One product, ready to buy: photo, name, pack size, price, "Add to cart" (opens the bag, which leads to checkout). */
export default function ProductCard({ product: p, as: Heading = 'h3' }: { product: Product; as?: 'h2' | 'h3' }) {
  const { addToCart } = useShop();
  const firstInStock = Math.max(0, p.options.findIndex((o) => o.inStock));
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const opt = p.options.find((o) => o.variantId === picked) ?? p.options[firstInStock];
  const to = `/products/${p.id}`;

  const add = async () => {
    setBusy(true);
    await addToCart(opt.variantId, 1);
    setBusy(false);
  };

  return (
    <article className="pc">
      <Link to={to} className="pc-photo" tabIndex={-1} aria-hidden="true"><CardMedia product={p} /></Link>
      <Heading className="pc-name"><Link to={to}>{p.shortName}</Link></Heading>
      {p.hook && <p className="pc-hook">{p.hook}</p>}
      {opt && (
        <div className="pc-buy">
          <p className="pc-price" aria-live="polite">
            {inr(opt.price)}
            <Was price={opt.price} mrp={opt.mrp} />
          </p>
          <div className="pc-sizes" role="group" aria-label={`${p.shortName} pack size`}>
            {p.options.map((o) => (
              <button key={o.variantId} type="button" aria-pressed={o.variantId === opt.variantId} onClick={() => setPicked(o.variantId)}>{o.size}</button>
            ))}
          </div>
          {p.hasGradeCustomization ? (
            <Link to={to} className="pc-add">Choose yours</Link>
          ) : (
            <button type="button" className="pc-add" disabled={busy || !opt.inStock} aria-label={opt.inStock ? `Add ${p.shortName} ${opt.size} to cart` : undefined} onClick={() => void add()}>
              {opt.inStock ? 'Add to cart' : 'Back soon'}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
