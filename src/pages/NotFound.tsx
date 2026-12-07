import { usePageMeta } from '../usePageMeta';
import { Link } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';

export default function NotFound() {
  usePageMeta(
    'Page not found | The Original',
    'This page took a nap. Go back to the shop.',
  );
  return (
    <>
      <Nav />
      <main className="not-found-page">
        <div className="cart-empty-state not-found-state">
          <div className="cart-empty-video-wrap">
            <video
              src="/assets/empty_cart_animation.webm"
              autoPlay
              loop
              muted
              playsInline
              preload="none"
              className="cart-empty-video"
            >
              <source src="/assets/empty_cart_animation.webm" type="video/webm" />
            </video>
          </div>
          <span className="not-found-tag">404</span>
          <h1 className="cart-empty-title">This page took a nap. 🦥</h1>
          <div className="cart-empty-actions">
            <Link to="/products" className="btn-primary cart-shop-btn">
              Go back to the shop.
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
