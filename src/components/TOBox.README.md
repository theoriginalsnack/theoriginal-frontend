# `<TOBox />` — Editing & Integration Guide

`<TOBox />` provides an interactive **"Pack your own TO Box"** experience with real pouch images and a realistic box, weight-based box filling, arc flight animations, and a closable carton lid that never delays cart updates.

## Files

- **Config & Math:** `src/config/box.config.ts` (`BOX`, `computeBoxTotals`, `formatBoxWeight`, `canFitPack`)
- **Component:** `src/components/TOBox.tsx` (`<TOBox />` and `<PouchImage />`)
- **Styles:** `src/styles/to-box.css` (uses existing site CSS tokens from `src/index.css`)
- **Media Assets Folder:** `public/to-box/README.md` (box layers and pouch photos)

## 1. Products, Prices, Limits & Copy

- **Products, pack sizes, prices and stock** come from Admin → Products (`src/data/boxProducts.ts`). Every published product with a weight in its pack size appears; gift sets and products with a grade choice do not.
- **Box limit, discount rule, WhatsApp number and words** are in `BOX` in `src/config/box.config.ts`. The discount line is hidden while `discount.enabled` is `false`.
- The GST and delivery line follows Admin → Settings.

## 2. Pouch & Box Images

See `public/to-box/README.md`. The box is three image layers in `public/to-box/`. Each pouch is the shared pouch photo plus that grade's cashew (picked by the product's grade key in Admin).

## 3. Connecting the Cart

`<TOBox />` exposes two props:

```tsx
<TOBox
  onAddBoxToCart={(lines) => {
    // lines: Array<{ productId: string; packGm: number; quantity: number; unitPrice: number }>
  }}
  onBuyNow={(lines) => {
    // Called right after onAddBoxToCart and animation start so checkout is never delayed
  }}
/>
```

- When omitted, `<TOBox />` adds each pack to the cart by its catalog `variantId`.
- The header cart icon in `src/components/Nav.tsx` carries `data-cart-target="true"` so the sealed box flies directly toward the cart icon on desktop and mobile.
