# `<KnowYourSizes />` — Editing & Tuning Guide

`<KnowYourSizes />` teaches one clear idea: the size number is the count. 180 cashews in one pound (450 gm) is **W180**, 240 is **W240**. **Skinny** and **Splits** are types, with no number.

## Files

- Component: `src/components/KnowYourSizes.tsx`
- Config: `src/config/sizes.config.ts`
- Styles: `src/styles/know-your-sizes.css`
- Assets: `public/know-sizes/` (`cashew_w180.webp`, `cashew_w240.webp`, `cashew_w320.webp`, `cashew_skinny.webp`, `cashew_splits.webp`)

## 1. Editing `SIZES` & Copy

Open `src/config/sizes.config.ts`:

- **`SIZES`**: Edit `count`, `tolerance`, `gramsEach`, `detail` (`line` for the types), `best`, or `file` for any entry.
  - Entries with `group: 'whole'` (`W180`, `W240`, `W320`) use the counted canvas tray.
  - Entries with `group: 'type'` (`Skinny`, `Splits`) render their dedicated type visualizers (reveal slider / split halves) with no W number or tray.
- **`KNOW_YOUR_SIZES_COPY`**: Heading, subline, group labels, captions, alt texts, CTA label (used until the catalog has the product), `shopUrl` (`/products`), and footnote.

## 2. Swapping Assets

Replace any WebP file in `public/know-sizes/` keeping the exact filename:

- `cashew_w180.webp`, `cashew_w240.webp`, `cashew_w320.webp`, `cashew_skinny.webp`, `cashew_splits.webp`: transparent cutouts of one real cashew each. If dimensions change significantly, update `CASHEW_DIMENSIONS` in `sizes.config.ts`.

## 3. Tuning the Tray Layout & Animations

In `src/config/sizes.config.ts`, edit `TRAY_CONFIG`:

```ts
export const TRAY_CONFIG = {
  cellScale: 0.95,      // cellSize = sqrt(trayArea / N) * 0.95 (controls visual density & size contrast)
  jitterFactor: 0.18,   // natural scatter inside each cell (clamped safely inside tray edges)
  scaleMin: 0.94,       // subtle organic size variance
  scaleMax: 1.06,
  staggerBatches: 12,   // number of batched fade-in groups (1 single rAF loop)
  countAnimMs: 1400,    // 0 -> N count block duration synchronized with tray fill
  trayEntranceMs: 1400, // total staggered tray fade-in duration
  trayFadeOutMs: 300,   // old tray fade-out duration before swapping
  splitsDriftMs: 900,   // splits halves parting duration
  sliderNudgeMs: 1400,  // one-time gentle reveal slider hint duration
};
```

- Each `N` uses a deterministic seed (`count * 2654435761`) so tray layouts stay consistent across renders and resizes.
- Low-end devices (`hardwareConcurrency <= 4` or `Save-Data`) automatically skip per-batch stagger and fade the completed tray once.
- `prefers-reduced-motion: reduce` disables counting, drifting, auto-nudge, and stagger, showing final states immediately with simple `200ms` fades.
