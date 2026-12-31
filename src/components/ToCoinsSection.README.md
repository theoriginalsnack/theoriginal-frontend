# `<ToCoinsSection />` — Editing Guide

`<ToCoinsSection />` enhances the Home page **TO Coins** section with a stream of small gold coins rolling in from the left edge along a subtle gold floor line (dragging the editorial copy in behind them) as a frosted glass jar with a **"TO Coins"** label strip and base coins slides in from the right; each rolling coin arcs into the open mouth of the jar, drops inside, and finishes with a soft glint.

## Files

- Component & Config: `src/components/ToCoinsSection.tsx` (`COINS` config at the top of the file)
- Styles: `src/styles/to-coins-section.css` (uses existing site CSS tokens from `src/index.css`; metallic gold gradients are scoped strictly to the coins and label strip)
- Official Monogram Slot: `public/brand/to-monogram.svg`

## 1. Editing Copy, Jar Label & Button Link

Open `src/components/ToCoinsSection.tsx` and edit the `COINS` object at the top:

```ts
export const COINS = {
  eyebrow: 'TO COINS',
  title: 'Eat. Earn. Repeat.',
  body: 'Every order earns you TO Coins. 1 coin is worth ₹1 on your next order.',
  note: 'Final rules shown at launch.',
  button: { label: 'See how TO Coins work', href: '/to-coins' },
  jarLabel: 'TO Coins',
  ...
  monogramSrc: '/brand/to-monogram.svg',
  comingSoon: { enabled: false, label: 'Launching soon' },
};
```

## 2. Swapping the Monogram Logo

Replace `public/brand/to-monogram.svg` (or update `COINS.monogramSrc`). If missing, the coins degrade cleanly to a `TO` mark.

## 3. Enabling the "Launching soon" Pill

Set `comingSoon.enabled: true` inside `COINS`. Default is `false`.

## 4. Motion & Accessibility Behavior

- **Trigger:** Plays automatically every time the section enters view (`IntersectionObserver`), resetting cleanly once scrolled fully off-screen.
- **Click / Tap / Keyboard:** Clicking the jar (or pressing `Enter` / `Space` while focused) replays the coins rolling and arcing into the jar.
- **Low-end / Save-Data devices:** Uses 3 rolling coins instead of 5 with a shorter timeline.
- **`prefers-reduced-motion: reduce`:** Shows the settled jar with coins inside and copy immediately; clicking plays a 200 ms glint.
