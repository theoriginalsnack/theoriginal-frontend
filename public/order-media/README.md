# `/public/order-media/` — Product Videos & Delivery Marker Assets

Drop your product clips and optional delivery marker into this folder, then list the product media entries inside `src/config/order.config.ts`.

## Expected File Names

| Product / Slot | Preferred (WebM) | Fallback (MP4) | Notes |
| --- | --- | --- | --- |
| W180 | `w180.webm` | `w180.mp4` | Listed in `PRODUCTS[0].media` |
| W240 | `w240.webm` | `w240.mp4` | Listed in `PRODUCTS[1].media` |
| W320 | `w320.webm` | `w320.mp4` | Listed in `PRODUCTS[2].media` |
| 2 Splits | `splits.webm` | `splits.mp4` | Listed in `PRODUCTS[3].media` |
| Skinny | `skinny.webm` | `skinny.mp4` | Listed in `PRODUCTS[4].media` |
| Delivery marker (optional) | `delivery-vehicle.webp` | `delivery-vehicle.svg` | Auto-detected by `<DeliveryRoute />`; falls back to a gold pouch-shaped dot if absent |

## Recommended Specs

- **Aspect ratio:** `4:5` (vertical portrait)
- **Resolution:** `720 × 900` px
- **Audio:** Silent (strip audio track completely with `-an` in ffmpeg)
- **Duration:** `3` to `6` seconds, seamless loop
- **Primary format:** `WebM` (VP9 or AV1), target **under 400 KB** per clip
- **Fallback format:** `MP4` (H.264, `yuv420p`, `+faststart`) for Safari / older iOS
- **GIFs:** Discouraged — GIFs are much larger and lower quality; convert to silent WebM + MP4 whenever possible. Static images (`.webp`, `.png`, `.jpg`) are also supported.

## Example `ffmpeg` Encode Commands

```bash
# Silent 720x900 WebM (target < 400 KB)
ffmpeg -i input.mov -an -vf "scale=720:900:force_original_aspect_ratio=increase,crop=720:900,fps=24" -c:v libvpx-vp9 -crf 36 -b:v 0 -deadline good w180.webm

# Silent 720x900 MP4 fallback
ffmpeg -i input.mov -an -vf "scale=720:900:force_original_aspect_ratio=increase,crop=720:900,fps=24" -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 28 -movflags +faststart w180.mp4
```

## Enabling a Clip in `src/config/order.config.ts`

```ts
media: [
  { src: '/order-media/w180.webm', type: 'video/webm' },
  { src: '/order-media/w180.mp4', type: 'video/mp4' },
],
```

When `media` is `[]` (or if a file fails to load, or on low-end / Save-Data devices), `<MediaSlot />` automatically displays the product's `fallbackImg` centered with a soft glow and slow 8 s floating motion.
