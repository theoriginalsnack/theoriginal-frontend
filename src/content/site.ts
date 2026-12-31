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
  signOff: 'The Original is our name, not our claim.',
} as const;

/**
 * Launch offer (15% off for the first 50 customers). Off until you confirm it.
 * To go live: set `live: true` here AND set the offer prices as "Selling price" on each pack in Admin → Products.
 */
export const LAUNCH_OFFER = { live: false, text: 'Launch offer: 15% off for our first 50 customers.' } as const;


/** Main menu: Shop · TO Box · Pack Calculator · Cashew School · About (account + cart are icons). */
export const MENU = [
  { label: 'Shop', to: '/products' },
  { label: 'TO Box', to: '/to-box' },
  { label: 'Pack Calculator', to: '/pack-calculator' },
  { label: 'Cashew School', to: '/cashew-school' },
  { label: 'About', to: '/about' },
] as const;
