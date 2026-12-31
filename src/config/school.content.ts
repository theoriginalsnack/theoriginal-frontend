/**
 * Single editable content file for Cashew School (/cashew-school).
 * Every string and number lives here. Any field set to "TO CONFIRM" is hidden in
 * production and rendered as a dev-only placeholder when ?debug=1 is in the URL.
 */

export const SCHOOL_META = {
  title: 'Cashew School | THE ORIGINAL',
  description:
    'Five minutes. Learn what W180, W240 and W320 mean, which cashew to buy, how cashews grow, and why Palasa.',
  eyebrow: 'CASHEW SCHOOL',
  readMeta: '7 lessons · about 5 minutes',
  scrollCue: 'Scroll',
  lesson1Headline: 'Smaller number. Bigger nut.',
  founderCaption: 'Founder · Palasa, Andhra Pradesh',
} as const;

export interface SchoolStep {
  n: number;
  title: string;
  text: string;
  media: string;
  caption: string;
  extra?: 'skinny-slider';
}

export interface SchoolPickerOption {
  id: string;
  label: string;
  grade: 'W180' | 'W240' | 'W320';
  why: string;
}

export const SCHOOL = {
  title: 'Cashew School.',
  subtitle: 'Five minutes. You will never buy cashews blindly again.',
  lessons: [
    {
      id: 1,
      title: 'What does the W mean?',
      body: 'In the cashew trade, W stands for whole. The number is the grade of the whole kernel. Smaller number, bigger and pricier nut. That is the whole rule.',
      sloth: 'Smaller number. Bigger nut. Lazy-approved.',
    },
    {
      id: 2,
      title: 'Which one should I buy?',
      body: 'TO CONFIRM',
      sloth: 'Tell me how you snack. I will do the rest.',
    },
    {
      id: 3,
      title: 'Tree to doorstep in 6 steps',
      sloth: 'Six steps. I watched all of them. Slowly.',
      steps: [
        {
          n: 1,
          title: 'It grows on a tree',
          text: 'The cashew nut hangs outside the cashew apple, inside a hard shell.',
          media: '/school/step-1-tree',
          caption: 'Photo: cashew apple and nut on the tree',
        },
        {
          n: 2,
          title: 'Harvest and dry',
          text: 'The nuts are picked and dried.',
          media: '/school/step-2-harvest',
          caption: 'Photo: harvested raw cashews drying in the sun',
        },
        {
          n: 3,
          title: 'Shelling',
          text: 'The hard shell is cracked open to get the kernel.',
          media: '/school/step-3-shelling',
          caption: 'Photo: shelling the cashew',
        },
        {
          n: 4,
          title: 'Peeling',
          text: 'The thin brown skin is taken off. Keep it on and you get Skinny.',
          media: '/school/step-4-peeling',
          caption: 'Photo: peeling the thin brown skin',
          extra: 'skinny-slider' as const,
        },
        {
          n: 5,
          title: 'Grading and sorting',
          text: 'Kernels are sorted by size into W180, W240 and W320. Split kernels are set aside as Splits.',
          media: '/school/step-5-grading',
          caption: 'Photo: grading and sorting whole kernels',
        },
        {
          n: 6,
          title: 'Pack and ship',
          text: 'The cashews are packed and sent to you.',
          media: '/school/step-6-pack',
          caption: 'Photo: packing fresh Palasa cashews',
        },
      ] as readonly SchoolStep[],
    },
    {
      id: 4,
      title: 'Why Palasa?',
      body: 'Palasa, in Andhra Pradesh, is known across India as the cashew capital. Cashew is a way of life here. Families, farms and processing units have been around it for generations. When people say “Palasa cashew”, they are talking about this place.',
      pull: 'We are from here. That is why we started this.',
      sloth: 'Born here. Packed here.',
      media: {
        hero: '/school/palasa-hero',
        heroCaption: 'Photo: Palasa cashew groves and village',
        founder: '/school/founder',
        founderCaption: 'Photo: founder portrait in Palasa',
      },
    },
    {
      id: 5,
      title: 'How to spot a mixed pack',
      sloth: 'Look closely. Trust your eyes.',
      points: [
        'Open the pack and look. Are the cashews close to the same size and shape?',
        'Big and small mixed together means mixed grades.',
        'A lot of crumbs and small pieces at the bottom means broken pieces.',
        'A plain pack with no grade written on it is a clue too.',
      ] as readonly string[],
      closing: 'Every Original pack carries its grade, so you always know what you are buying.',
      media: {
        mixed: '/school/mixed-pile',
        mixedCaption: 'Photo: mixed pack with uneven sizes and crumbs',
        graded: '/school/graded-pile',
        gradedCaption: 'Photo: single-grade pack with uniform whole kernels',
      },
    },
    {
      id: 6,
      title: 'How to store cashews',
      sloth: 'Cool. Dry. Zipped. Easy.',
      points: [
        'Keep them in a cool, dry place, away from direct sunlight.',
        'Zip the pouch every time.',
        'Refrigeration is recommended.',
      ] as readonly string[],
    },
    {
      id: 7,
      title: 'How home delivery works',
      body: 'We are the first brand bringing Palasa cashews to an e-commerce, home-delivery model. Pick your grade and pack, add it to your cart and check out. We pack it and send it. Andhra Pradesh orders go from Palasa. Telangana and Bangalore orders go from Hyderabad. We deliver across India.',
      sloth: 'From Palasa to your door.',
    },
  ] as const,
  picker: {
    // Lesson 2 interaction. ALL VALUES TO CONFIRM: do not present as final.
    question: 'What are you buying for?',
    options: [
      { id: 'snacking', label: 'Snacking', grade: 'W240', why: 'TO CONFIRM' },
      { id: 'gifting', label: 'Gifting', grade: 'W180', why: 'TO CONFIRM' },
      { id: 'curries', label: 'Curries', grade: 'W320', why: 'TO CONFIRM' },
      { id: 'sweets', label: 'Sweets', grade: 'W320', why: 'TO CONFIRM' },
    ] as readonly SchoolPickerOption[],
  },
  cta: {
    label: 'Pick your grade',
    href: '/#order',
    whatsapp:
      'https://wa.me/916302009886?text=Hi%2C%20I%20want%20to%20order%20(grade)%2C%20(pack%20size)%2C%20(quantity)',
  },
  closing: 'Class dismissed.',
  slothSrc: '/school/sloth.webp',
  cheatsheetImageSrc: '/school/cheatsheet.png',
};

export const CHEATSHEET = {
  title: 'Cashew School in 1 image',
  lines: [
    'W = whole kernel',
    'Smaller number = bigger, pricier nut',
    'Skinny = skin on. Splits = cut in halves',
    'Palasa = cashew capital',
    'Mixed sizes or crumbs = mixed pack',
    'Store cool, dry, zipped',
  ] as readonly string[],
} as const;

export const GRADE_CUTOUT_MAP: Record<'W180' | 'W240' | 'W320', string> = {
  W180: '/know-sizes/cashew_w180.webp',
  W240: '/know-sizes/cashew_w240.webp',
  W320: '/know-sizes/cashew_w320.webp',
};

/** Returns true when a content string is still marked "TO CONFIRM". */
export function isToConfirm(value: string | undefined | null): boolean {
  return typeof value === 'string' && value.trim().toUpperCase() === 'TO CONFIRM';
}
