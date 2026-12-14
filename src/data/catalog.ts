import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { mediaUrl } from '../lib/env';

/**
 * Storefront catalog, read from GET /api/publicproduct/catalog and adapted to the shape the
 * storefront components render. Products are edited in the admin panel; nothing here is hard-coded.
 */

// ── API shape (backend catalog.service.ts) ───────────────────────────────────

interface ApiVariant {
  id: string;
  sku: string;
  name: string | null;
  size: string;
  grade: string | null;
  mrp: number;
  price: number;
  available: number;
  inStock: boolean;
  isCodAllowed: boolean;
  minQty: number;
  maxQty: number | null;
  image: string | null;
}

interface ApiProduct {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  brand: string | null;
  categories: { id: string; name: string }[];
  rating: number;
  reviewCount: number;
  metadata: Record<string, unknown>;
  images: string[];
  sections: { title: string; subtitle: string | null; body: string }[];
  variants: ApiVariant[];
}

// ── Storefront shape ─────────────────────────────────────────────────────────

export interface ProductOption {
  variantId: string;
  sku: string;
  size: string;
  price: number;
  mrp: number;
  save: string;
  inStock: boolean;
  available: number;
  maxQty: number | null;
  codAllowed: boolean;
}

export interface Product {
  /** URL slug, e.g. "w180" (also the route id: /products/w180). */
  id: string;
  /** Backend product id. */
  productId: string;
  name: string;
  /** Concise name for page titles, e.g. "Chocolate Cashew". */
  shortName: string;
  grade: string;
  gradeKey: string;
  /** Category key: "cashews" | "flavours-mixes" | "gifting" | … (slug of the category name). */
  category: string;
  categoryLabel: string;
  tagline: string;
  desc: string;
  fullStory: string;
  image: string;
  gallery: string[];
  badge: string;
  rating: number;
  reviewCount: number;
  origin: string;
  fssai: string;
  /** Pack sizes. For grade-customisable products this is the first grade's sizes. */
  options: ProductOption[];
  hasGradeCustomization: boolean;
  customGrades?: string[];
  gradeOptions?: Record<string, ProductOption[]>;
  specs: Record<string, string>;
  nutritionPer100g?: Record<string, string>;
  aPlusContent: { title: string; subtitle: string; body: string }[];
  // Website content (doc section 4), from product metadata; every field has a safe fallback.
  /** One-line hook under the title, e.g. "The big bite." */
  hook: string;
  /** Short line for cards / grade tiles. */
  cardLine: string;
  seoTitle: string;
  seoDescription: string;
  whyHeading: string;
  whyBody: string;
  bestFor: string[];
  slothLine: string;
  bestForSlide: string;
  imageAlt: string;
  faqs: { q: string; a: string }[];
  /** Pack Calculator purposes this product is suggested for (set in Admin → Products). */
  calculatorFor: Purpose[];
  /** Product-page Details rows (ingredients, allergen, storage…), edited in Admin → Products. */
  details: { label: string; value: string }[];
}

export type Purpose = 'snacking' | 'cooking' | 'gifting' | 'mix';
export const PURPOSES: Purpose[] = ['snacking', 'cooking', 'gifting', 'mix'];

const PLACEHOLDER_IMAGE = '/assets/pouch.webp';

const slugify = (s: string) => s.toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const strRecord = (v: unknown): Record<string, string> =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'string')) as Record<string, string>
    : {};

const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : []);
const faqList = (v: unknown): { q: string; a: string }[] =>
  Array.isArray(v)
    ? v.flatMap((f) => (f && typeof f === 'object' && typeof f.q === 'string' && typeof f.a === 'string' ? [{ q: f.q, a: f.a }] : []))
    : [];

const detailList = (v: unknown): { label: string; value: string }[] =>
  Array.isArray(v)
    ? v.flatMap((d) => (d && typeof d === 'object' && typeof d.label === 'string' && typeof d.value === 'string' && d.label.trim() ? [{ label: d.label, value: d.value }] : []))
    : [];

const toOption = (v: ApiVariant): ProductOption => ({
  variantId: v.id,
  sku: v.sku,
  size: v.size,
  price: v.price,
  mrp: v.mrp,
  save: v.mrp > v.price ? `Save ₹${Math.round(v.mrp - v.price)}` : '',
  inStock: v.inStock,
  available: v.available,
  maxQty: v.maxQty,
  codAllowed: v.isCodAllowed,
});

export function toProduct(p: ApiProduct): Product {
  const meta = p.metadata;
  const category = p.categories[0]?.name ?? 'Cashews';
  const grades = [...new Set(p.variants.map((v) => v.grade).filter((g): g is string => Boolean(g)))];
  const hasGradeCustomization = grades.length > 1;
  const gradeOptions = hasGradeCustomization
    ? Object.fromEntries(grades.map((g) => [g, p.variants.filter((v) => v.grade === g).map(toOption)]))
    : undefined;
  const images = p.images.map((u) => mediaUrl(u)).filter((u): u is string => Boolean(u));
  const gallery = images.length > 0 ? images : [mediaUrl(p.variants[0]?.image) ?? PLACEHOLDER_IMAGE];

  return {
    id: p.slug,
    productId: p.id,
    name: p.name,
    shortName: str(meta.shortName, p.name),
    grade: str(meta.grade),
    gradeKey: str(meta.gradeKey),
    category: slugify(category),
    categoryLabel: category,
    tagline: str(meta.tagline),
    desc: p.description ?? '',
    fullStory: str(meta.fullStory),
    image: gallery[0],
    gallery,
    badge: str(meta.badge),
    rating: p.rating,
    reviewCount: p.reviewCount,
    origin: str(meta.origin),
    fssai: str(meta.fssai),
    options: hasGradeCustomization ? gradeOptions![grades[0]] : p.variants.map(toOption),
    hasGradeCustomization,
    customGrades: hasGradeCustomization ? grades : undefined,
    gradeOptions,
    specs: strRecord(meta.specs),
    nutritionPer100g: meta.nutritionPer100g ? strRecord(meta.nutritionPer100g) : undefined,
    aPlusContent: p.sections.map((s) => ({ title: s.title, subtitle: s.subtitle ?? '', body: s.body })),
    hook: str(meta.hook, str(meta.tagline)),
    cardLine: str(meta.cardLine, p.description ?? ''),
    seoTitle: str(meta.seoTitle, `${p.name} | The Original`),
    seoDescription: str(meta.seoDescription, p.description ?? ''),
    whyHeading: str(meta.whyHeading),
    whyBody: str(meta.whyBody),
    bestFor: strList(meta.bestFor),
    slothLine: str(meta.slothLine),
    bestForSlide: str(meta.bestForSlide),
    imageAlt: str(meta.imageAlt, p.name),
    faqs: faqList(meta.faqs),
    calculatorFor: strList(meta.calculatorFor).filter((x): x is Purpose => (PURPOSES as string[]).includes(x)),
    details: detailList(meta.details),
  };
}

// ── Hooks ────────────────────────────────────────────────────────────────────

export const CATALOG_QUERY_KEY = ['catalog'] as const;

export function useCatalog() {
  const query = useQuery({
    queryKey: CATALOG_QUERY_KEY,
    queryFn: async () => (await api<ApiProduct[]>('/publicproduct/catalog')).map(toProduct),
    staleTime: 5 * 60_000,
  });
  const products = useMemo(() => query.data ?? [], [query.data]);
  return useMemo(
    () => ({
      products,
      isLoading: query.isPending,
      error: query.error,
      getById: (slug: string | undefined) => (slug ? products.find((p) => p.id === slug.toLowerCase()) ?? null : null),
      /** Lookup by any of a product's variant ids (cart lines are keyed by variant). */
      getByVariantId: (variantId: string) =>
        products.find((p) => [...p.options, ...Object.values(p.gradeOptions ?? {}).flat()].some((o) => o.variantId === variantId)) ?? null,
      recommendedFor: (slug: string, limit = 3) => products.filter((p) => p.id !== slug).slice(0, limit),
    }),
    [products, query.isPending, query.error],
  );
}

/** Every option (all grades) of a product. */
export const allOptions = (p: Product): ProductOption[] =>
  p.hasGradeCustomization ? Object.values(p.gradeOptions ?? {}).flat() : p.options;

/** Cheapest in-catalog pack, for "From ₹410 (350 gm)" card lines. */
export const fromOption = (p: Product): ProductOption | undefined =>
  allOptions(p).reduce<ProductOption | undefined>((min, o) => (!min || o.price < min.price ? o : min), undefined);
