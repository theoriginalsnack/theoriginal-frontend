import type { Product } from '../data/catalog';
import '../styles/card-media.css';

/**
 * Product card photo: photo 1 by default, photo 2 (if the product has one) crossfades in while the card is
 * hovered. Both share one box, so nothing shifts. Photo order is set in Admin → Products → Photos.
 */
export default function CardMedia({ product, className = '' }: { product: Pick<Product, 'gallery' | 'imageAlt'>; className?: string }) {
  const [first, second] = product.gallery;
  return (
    <span className={`card-media ${second ? 'has-alt' : ''} ${className}`}>
      <img src={first} alt={product.imageAlt} width={1178} height={1280} loading="lazy" decoding="async" />
      {second && <img className="card-media-alt" src={second} alt="" aria-hidden="true" width={1178} height={1280} loading="lazy" decoding="async" />}
    </span>
  );
}
