import { BRAND } from '../content/site';
import { TO_BOX_RATE } from '../lib/toBox';

/**
 * Stacking "How to Order" cards (4 steps: From Palasa to your door).
 * Edit copy and links here.
 */
export type OrderStepTone = 'cream' | 'gold' | 'navy';

export interface OrderStepCard {
  id: string;
  index: number;
  tag: string;
  title: string;
  body: string;
  /** Optional second line (e.g. TO Box combo line on Step 2). */
  subBody?: string;
  /** Optional WhatsApp button. */
  bulkLink?: {
    label: string;
    href: string;
  };
  link?: {
    label: string;
    to: string;
    /** true for same-page #hash anchors, false for React Router routes. */
    isHash?: boolean;
  };
  visual:
    | { kind: 'cutout'; src: string; alt: string; width: number; height: number }
    | { kind: 'photo'; src: string; alt: string; width: number; height: number }
    | { kind: 'route'; origin: 'Palasa' | 'Hyderabad'; destinationCity: string; showHub: boolean };
  tone: OrderStepTone;
}

/** Live TO Box combo discount derived directly from src/lib/toBox.ts (currently 10%). */
export const TO_BOX_PERCENT = Math.round(TO_BOX_RATE * 100);

export const HOW_TO_ORDER_COPY = {
  eyebrow: 'How to order',
  heading: 'From Palasa to your door.',
  ctaLabel: 'Pick your grade',
  ctaHref: '/products',
} as const;

export const HOW_TO_ORDER_CARDS: readonly OrderStepCard[] = [
  {
    id: 'select-grade',
    index: 1,
    tag: 'Grade',
    title: 'Select your grade',
    body: 'Smaller W number, bigger cashew.', // product names from Admin are added in front,
    link: {
      label: 'See the size guide',
      to: '#sizes',
      isHash: true,
    },
    visual: {
      kind: 'cutout',
      src: '/know-sizes/cashew_w180.webp',
      alt: 'Whole Palasa W180 cashew kernel',
      width: 400,
      height: 526,
    },
    tone: 'gold',
  },
  {
    id: 'pick-size',
    index: 2,
    tag: 'Pack size',
    title: 'Pick your size',
    body: 'Small pack or big pack.', // replaced by the pack sizes in Admin once they load
    bulkLink: {
      label: 'Bulk? WhatsApp us',
      href: BRAND.whatsapp('Hi The Original, I would like to ask about bulk packs (1 kg or more).'),
    },
    subBody: `Want a mix? Pick any 4 packs in a TO Box and save ${TO_BOX_PERCENT}%.`,
    link: {
      label: 'Build your TO Box',
      to: '/to-box',
      isHash: false,
    },
    visual: {
      kind: 'cutout',
      src: '/assets/pouch-cutout.webp',
      alt: 'The Original Palasa cashew pouch',
      width: 390,
      height: 560,
    },
    tone: 'navy',
  },
  {
    id: 'checkout',
    index: 3,
    tag: 'Checkout',
    title: 'Checkout',
    body: 'Add your details and pay securely. No account needed.',
    visual: {
      kind: 'photo',
      src: '/assets/hero-poster.webp',
      alt: 'The Original Palasa cashews packed fresh at origin',
      width: 1280,
      height: 720,
    },
    tone: 'gold',
  },
  {
    id: 'at-your-door',
    index: 4,
    tag: 'Delivery',
    title: 'At your door',
    body: "Palasa cashews, directly to your doorstep. That's it.",
    visual: {
      kind: 'route',
      origin: 'Palasa',
      destinationCity: 'Your door',
      showHub: true,
    },
    tone: 'navy',
  },
];
