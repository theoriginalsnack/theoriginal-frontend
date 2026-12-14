import { useParams } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import ProductDetailClient from '../components/ProductDetailClient';
import { useCatalog } from '../data/catalog';
import PageLoader from '../components/PageLoader';
import NotFound from './NotFound';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { getById, isLoading } = useCatalog();
  const product = getById(id);

  if (!product) return isLoading ? <PageLoader /> : <NotFound />;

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
