import { usePageMeta } from '../usePageMeta';
import ProductsPageClient from '../components/ProductsPageClient';

export default function ProductsPage() {
  usePageMeta(
    'Buy Palasa Cashews Online | W180, W240, W320, Splits | The Original',
    'Shop pure Palasa cashews by grade. 350 gm and 500 gm packs. One grade per pack, no broken pieces, delivered across India.',
  );
  return <ProductsPageClient />;
}
