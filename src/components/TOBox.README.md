# `<TOBox />` — Editing & Integration Guide

`<TOBox />` provides an interactive **"Pack your own TO Box"** experience with real pouch slots (and theme-matched CSS placeholders), weight-based box filling, arc flight animations, and a closable carton lid that never delays cart updates.

## Files

- **Config & Math:** `src/config/box.config.ts` (`BOX`, `PRODUCTS`, `computeBoxTotals`, `formatBoxWeight`, `canFitPack`)
- **Component:** `src/components/TOBox.tsx` (`<TOBox />` and `<PouchImage />`)
- **Styles:** `src/styles/to-box.css` (uses existing site CSS tokens from `src/index.css`)
- **Media Assets Folder:** `public/to-box/README.md` (expected pouch and carton filenames & specs)

## 1. Editing Limits, Prices, Discount & Copy

Open `src/config/box.config.ts` and edit `BOX` and `PRODUCTS`:

```ts
export const BOX = {
  maxGrams: 2000, // Update once the real box weight limit is finalized
  packSizes: [350, 500],
  defaultPack: 500,
  gstPercent: 5,
  discount: {
    enabled: false, // Flip to true once the combo rule is confirmed
    percent: 15,
    rule: { type: 'minGrams', value: 1000 }, // 'minGrams' or 'minPacks'
    label: 'Combo offer',
  },
  whatsapp: '916302009886',
  ...
};
```

- **Prices:** Stored per pack in INR, excluding GST. Setting `prices: null` (as on `Skinny`) hides the `+` control, prevents adding to the box, and renders the WhatsApp inquiry link.
- **Discounts:** Hidden completely while `discount.enabled` is `false`. When `true`, activates automatically once `rule` (`minGrams` or `minPacks`) is satisfied.

## 2. Swapping Placeholder Pouches & Carton Images

Drop transparent WebP files into `public/to-box/` using the filenames listed in `public/to-box/README.md`:

- Pouches: `pouch-w180-500.webp`, `pouch-w180-350.webp`, `pouch-w240-500.webp`, etc.
- Carton layers: `carton-open.webp`, `carton-front.webp`, `carton-lid.webp`.

`<PouchImage />` and `<TOBox />` automatically detect and display any uploaded image and fall back cleanly to the built-in CSS shapes if any file is missing.

## 3. Connecting the Cart

`<TOBox />` exposes two props:

```tsx
<TOBox
  onAddBoxToCart={(lines) => {
    // lines: Array<{ productId: string; packGm: 350 | 500; quantity: number; unitPrice: number }>
  }}
  onBuyNow={(lines) => {
    // Called right after onAddBoxToCart and animation start so checkout is never delayed
  }}
/>
```

- When omitted, `<TOBox />` automatically bridges to the project's `useShop().addToCart` + `useCatalog()` (matching each `{ productId, packGm }` to its live catalog `variantId`) and falls back to a non-blocking stub (`window.__lastTOBoxCartLines`) when the catalog API is offline.
- The header cart icon in `src/components/Nav.tsx` carries `data-cart-target="true"` so the sealed box flies directly toward the cart icon on desktop and mobile.
