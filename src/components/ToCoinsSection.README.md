# `<ToCoinsSection />` — Editing Guide

`<ToCoinsSection />` enhances the Home page **TO Coins** section with a pure-CSS 3D gold coin that rolls in from the left edge along a subtle gold floor line—dragging the editorial copy into view left-to-right directly behind it—then rises and spins down face-forward on the right and sweeps a single glint across its face.

## Files

- Component & Config: `src/components/ToCoinsSection.tsx` (`COINS` config at the top of the file)
- Styles: `src/styles/to-coins-section.css` (uses existing site CSS tokens from `src/index.css`; metallic gold gradients are scoped strictly to the coin)
- Official Monogram Slot: `public/brand/to-monogram.svg` (extracted from the official vector path in `public/favicon.svg`)

## 1. Editing Copy & Button Link

Open `src/components/ToCoinsSection.tsx` and edit the `COINS` object at the top:

```ts
export const COINS = {
  eyebrow: 'TO COINS',
  title: 'Eat. Earn. Repeat.',
  body: 'Every order earns you TO Coins. 1 coin is worth ₹1 on your next order.',
  note: 'Final rules shown at launch.',
  button: { label: 'See how TO Coins work', href: '/to-coins' },
  frontRim: 'TO COINS',
  backCenter: '₹1',
  backSub: 'PER COIN',
  monogramSrc: '/brand/to-monogram.svg',
  comingSoon: { enabled: false, label: 'Launching soon' },
};
```

- `button.href` supports both React Router paths (e.g. `'/to-coins'`) and same-page hash links (e.g. `'#to-coins-rules'`).
- `frontRim` controls the curved uppercase rim text along the top and bottom of the coin's front face.
- `backCenter` and `backSub` control the back face visible while the coin spins.

## 2. Swapping the Center Monogram Logo

Replace `public/brand/to-monogram.svg` with your own SVG or PNG (keep the filename, or update `COINS.monogramSrc` to e.g. `'/brand/to-monogram.png'`).

- If the file is missing or fails to load, the coin degrades gracefully and still shows the milled rim, curved `TO COINS` text, and a clean gold center medallion.

## 3. Enabling the "Launching soon" Pill

Set `comingSoon.enabled: true` inside `COINS` in `src/components/ToCoinsSection.tsx`:

```ts
comingSoon: { enabled: true, label: 'Launching soon' },
```

When `enabled: false` (default), no pill is rendered.

## 4. Motion & Accessibility Behavior

- **Trigger:** Plays automatically every time the section enters view (`IntersectionObserver`), resetting cleanly once scrolled fully off-screen.
- **Click / Tap / Keyboard:** Clicking the coin (or pressing `Enter` / `Space` while focused) plays a 1.4 s `rotateY` spin + glint sweep.
- **Low-end / Save-Data devices:** Automatically uses 6 edge layers instead of 12, skips the wobble, and shortens the timeline to ~2.8 s.
- **`prefers-reduced-motion: reduce`:** Shows the settled coin and text immediately with no roll, spin, wobble, or idle shimmer; clicking the coin plays a simple 200 ms glint.
