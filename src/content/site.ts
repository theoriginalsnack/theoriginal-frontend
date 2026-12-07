/** Brand facts used across the site. Change a number or address here, not in the pages. */
export const BRAND = {
  phoneDisplay: '63020 09886',
  phoneE164: '+916302009886',
  whatsapp: (text = 'Hi The Original, I need help.') => `https://wa.me/916302009886?text=${encodeURIComponent(text)}`,
  email: 'contact@theoriginal.in',
  instagram: 'theoriginal.snack',
  instagramUrl: 'https://instagram.com/theoriginal.snack',
  address: 'The Original, Palasa, Srikakulam, Andhra Pradesh 532222',
  fssai: '10126001000104',
  gstin: '37CXQPC1090K1Z6',
  priceNote: 'Prices are per pack. 5% GST is added at billing. Delivery charges extra. Prices may change with market rates.',
  signOff: 'The Original is our name, not our claim.',
} as const;

/**
 * Launch offer (15% off for the first 50 customers). Off until you confirm it.
 * To go live: set `live: true` here AND set the offer prices as "Selling price" on each pack in Admin → Products.
 */
export const LAUNCH_OFFER = { live: false, text: 'Launch offer: 15% off for our first 50 customers.' } as const;

export const ANNOUNCEMENT = LAUNCH_OFFER.live ? LAUNCH_OFFER.text : 'Real Palasa cashews, delivered across India. 💙';

/** Main menu (doc: Shop · TO Box · Pack Calculator · Cashew School · Our Story · FAQ). */
export const MENU = [
  { label: 'Shop', to: '/products' },
  { label: 'TO Box', to: '/to-box' },
  { label: 'Pack Calculator', to: '/pack-calculator' },
  { label: 'Cashew School', to: '/cashew-school' },
  { label: 'Our Story', to: '/about' },
  { label: 'FAQ', to: '/faq' },
] as const;
