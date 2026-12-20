import { gramsOf } from '../lib/packPlan.ts';
import type { BoxProduct } from '../config/box.config.ts';
import type { Product } from './catalog.ts';

/** Products that can be sold by weight: one price per pack size, no grade choice, not a gift set. */
export const soldByWeight = (products: Product[]) =>
  products.filter((p) => !p.hasGradeCustomization && p.category !== 'gifting' && p.options.some((o) => gramsOf(o.size)));

/** TO Box shelf, straight from Admin → Products: names, photos, pack sizes, prices and stock. */
export const toBoxProducts = (products: Product[]): BoxProduct[] =>
  soldByWeight(products).map((p) => ({
    id: p.id,
    name: p.shortName,
    gallery: p.gallery,
    imageAlt: p.imageAlt,
    packs: p.options.flatMap((o) => {
      const gm = gramsOf(o.size);
      return gm ? [{ gm, price: o.price, mrp: o.mrp, variantId: o.variantId, inStock: o.inStock }] : [];
    }),
  }));

/** Every pack size on sale, smallest first. */
export const packSizesOf = (items: readonly BoxProduct[]) => [...new Set(items.flatMap((p) => p.packs.map((k) => k.gm)))].sort((a, b) => a - b);

/** "W180, W240 and Skinny"-style list. */
const listText = (all: string[], joiner: string) =>
  all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} ${joiner} ${all[all.length - 1]}`;

/** Every cashew on sale by name; empty while the catalog is loading. */
export const productNamesText = (products: Product[], joiner = 'or') => listText(soldByWeight(products).map((p) => p.shortName), joiner);

/** "350 gm and 500 gm"; empty while the catalog is loading. */
export function packSizesText(products: Product[], joiner = 'and'): string {
  const all = packSizesOf(toBoxProducts(products)).map((gm) => (gm >= 1000 ? `${gm / 1000} kg` : `${gm} gm`));
  return listText(all, joiner);
}
