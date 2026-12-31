import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packSizesOf, packSizesText, toBoxProducts } from './boxProducts.ts';
import type { Product } from './catalog.ts';

const item = (id: string, sizes: [string, number, boolean?][], extra: Partial<Product> = {}) =>
  ({
    id, shortName: id.toUpperCase(), gallery: [`/${id}.jpg`], imageAlt: id, category: 'cashews', hasGradeCustomization: false,
    options: sizes.map(([size, price, inStock = true]) => ({ variantId: `${id}-${size}`, size, price, mrp: price, inStock })),
    ...extra,
  }) as unknown as Product;

test('the shelf follows Admin: photos, packs, prices, stock and variant ids', () => {
  const [p] = toBoxProducts([item('w180', [['500 gm', 730], ['350 gm', 510, false]])]);
  assert.deepEqual(p.gallery, ['/w180.jpg']);
  assert.deepEqual(p.packs, [
    { gm: 500, price: 730, mrp: 730, variantId: 'w180-500 gm', inStock: true },
    { gm: 350, price: 510, mrp: 510, variantId: 'w180-350 gm', inStock: false },
  ]);
});

test('a size added in Admin shows up by itself', () => {
  const products = [item('a', [['500 gm', 600], ['350 gm', 420]]), item('b', [['1 kg', 1100]])];
  assert.deepEqual(packSizesOf(toBoxProducts(products)), [350, 500, 1000]);
  assert.equal(packSizesText(products), '350 gm, 500 gm and 1 kg');
  assert.equal(packSizesText([]), '');
});

test('gift sets, grade-choice products and packs without a weight stay out', () => {
  const products = [
    item('gift', [['500g Gift Box', 850]], { category: 'gifting' }),
    item('choco', [['200g', 390]], { hasGradeCustomization: true }),
    item('tin', [['Tin', 300]]),
  ];
  assert.deepEqual(toBoxProducts(products), []);
});
