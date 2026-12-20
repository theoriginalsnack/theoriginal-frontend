import type { Product } from './catalog';
import { BRAND } from '../content/site';

export interface Faq {
  id: string;
  question: string;
  answer: string;
  category?: string;
}

const faq = (prefix: string) => (question: string, answer: string, i: number): Faq => ({ id: `${prefix}-${i + 1}`, question, answer });

/** Website content doc, section 12 (FAQ page). */
export const SITE_FAQS: Faq[] = ([
  ['Is it really from Palasa?', 'Yes. Palasa is where we are from. Every pack is sourced from the Palasa belt, India’s cashew capital.'],
  ['What do W180, W240 and W320 mean?', 'W is the grade for a whole cashew. A smaller number means a bigger and pricier nut. W180 is the biggest, W320 the smallest of our whole grades.'],
  ['What are Splits and Skinny?', 'Splits are cashews split into two halves. Skinny is a cashew with the thin brown skin left on.'],
  ['Will I get mixed sizes in a pack?', 'No. Every pack is one grade.'],
  ['Will there be broken pieces?', 'Whole grades are sold unbroken. Splits are sold as splits and labelled that way.'],
  ['Which pack sizes do you have?', 'Each cashew’s page shows the packs on sale.'],
  ['How do I order?', 'Pick a grade and pack on the website, add to cart and check out.'],
  ['What is the final price?', 'Prices are per pack. Prices include GST. Your cart shows delivery before you pay, and the total at checkout is what you pay.'],
  ['Where do you deliver?', 'All over India. Andhra Pradesh orders go from Palasa. Telangana and Bangalore orders go from Hyderabad.'],
  ['Is it fresh?', 'Every pack has its packed on and use by dates printed on it.'],
  ['Do you add colours or preservatives?', 'No. Just cashews. They contain tree nuts.'],
  ['How should I store them?', 'In a cool, dry place away from sunlight. Zip the pouch after every use. Refrigeration is recommended.'],
  ['Do you take bulk or gifting orders?', 'Yes. Fill the form on our Bulk Orders page and we will call you.'],
  ['Is someone there if I need help?', `Yes. Support is available 24/7. WhatsApp or call ${BRAND.phoneDisplay}.`],
  ['What are TO Coins?', 'Coins you earn on every order when you are signed in. 1 coin is worth ₹1 off a later order. They arrive when your order is delivered. The TO Coins page has the current rules.'],
  ['What is a TO Box?', 'A pack of 4. Pick any 4 packs, any grade and size, and get 10% additional off.'],
  ['How do I know how much to buy?', 'Use our Pack Calculator. Tell us how many people are eating and how much, and we plan the packs.'],
  ['Will you sell other dry fruits?', 'Yes, they are coming. Chocolate cashews come first.'],
] as const).map(([q, a], i) => faq('faq')(q, a, i));

/** Home page "Quick answers" (doc section 2). */
export const HOMEPAGE_FAQS: Faq[] = ([
  ['Is it really Palasa?', 'Yes. Palasa is where we are from.'],
  ['Will my pack have mixed sizes?', 'No. One grade per pack.'],
  ['How do I order?', 'Pick a grade and pack, add to cart and check out.'],
] as const).map(([q, a], i) => faq('faq-home')(q, a, i));

/** Fallback product-page questions (product-specific ones come from the product's metadata). */
export function getProductFaqs(product: Product | null): Faq[] {
  if (!product) return [];
  return ([
    ['Which packs can I get?', `${product.options.map((o) => o.size).join(' and ')}.`],
    ['How should I store it?', 'Store in a cool, dry and hygienic place, away from direct sunlight. Zip the pouch after every use. Refrigeration is recommended.'],
    ['Where do you deliver?', 'All over India. Andhra Pradesh orders go from Palasa. Telangana and Bangalore orders go from Hyderabad.'],
  ] as const).map(([q, a], i) => faq(`pdp-${product.id}`)(q, a, i));
}
