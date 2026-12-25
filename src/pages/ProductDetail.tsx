import { useParams } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import ProductDetailClient from '../components/ProductDetailClient';
import { useCatalog } from '../data/catalog';
import PageLoader from '../components/PageLoader';
import ShopUnavailable from '../components/ShopUnavailable';
import NotFound from './NotFound';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { getById, isLoading, unavailable, retry } = useCatalog();
  const product = getById(id);

  if (!product) return isLoading ? <PageLoader /> : unavailable ? <ShopUnavailable onRetry={retry} /> : <NotFound />;

  return (
    <>
      <Nav />
      <main>
        {/* key resets per-product state (selected size, gallery) when navigating between products */}
        <ProductDetailClient key={product.id} product={product} />
      </main>
      <Footer />
    </>
  );
}
