# `/public/to-box/` — Product Pouch & Carton Assets

Drop real transparent WebP images into this folder to automatically replace the built-in CSS placeholders in `<TOBox />`. No code changes are required if you keep the filenames below.

## Expected Filenames

### Pouches (transparent WebP)
- `pouch-w180-500.webp` — W180 500 gm pouch
- `pouch-w180-350.webp` — W180 350 gm pouch
- `pouch-w240-500.webp` — W240 500 gm pouch
- `pouch-w240-350.webp` — W240 350 gm pouch
- `pouch-w320-500.webp` — W320 500 gm pouch
- `pouch-w320-350.webp` — W320 350 gm pouch
- `pouch-splits-500.webp` — 2 Splits 500 gm pouch
- `pouch-splits-350.webp` — 2 Splits 350 gm pouch

*(Optional)* If you add a visual for Skinny, set `pouch` paths on the `skinny` entry in `src/config/box.config.ts`.

### Carton Layers (transparent WebP, 4:3 ratio)
- `carton-open.webp` — Back wall and open interior of the carton (renders behind the packed pouches)
- `carton-front.webp` — Front panel of the carton (renders in front of the pouches so they sit inside the box)
- `carton-lid.webp` — Top lid that slides/fades closed when clicking **Buy now** or **Add to cart**

## Recommended Specs
- **Format:** Transparent WebP (`lossy` quality ~82–88 or lossless alpha).
- **Pouches:** Upright, straight front-facing, consistent camera angle and studio lighting across all grades and sizes, minimal transparent padding around the pouch edges.
- **Carton:** `4:3` aspect ratio, **max 900 px wide** (e.g. `900 × 675`), all three layers (`open`, `front`, `lid`) exported on the exact same canvas so they register cleanly on top of each other.
- **File size:** Keep every file **under 150 KB**.
