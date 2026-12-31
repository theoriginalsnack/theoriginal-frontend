# `/public/school/` — Cashew School Media Assets

Drop photos or silent video loops into this folder using the exact base names below. `<MediaSlot />` automatically resolves video first (`.webm`, `.mp4`), then images (`.webp`, `.jpg`, `.png`, `.gif`), and falls back cleanly to a designed gold-hairline placeholder when a file is absent.

## Expected File Base Names & Recommended Ratios

| Base Name | Where Used | Aspect Ratio | Recommended Format |
| --- | --- | --- | --- |
| `step-1-tree` | Lesson 3 · Step 1 (It grows on a tree) | `4:5` | WebP image or silent WebM + MP4 loop |
| `step-2-harvest` | Lesson 3 · Step 2 (Harvest and dry) | `4:5` | WebP image or silent WebM + MP4 loop |
| `step-3-shelling` | Lesson 3 · Step 3 (Shelling) | `4:5` | WebP image or silent WebM + MP4 loop |
| `step-4-peeling` | Lesson 3 · Step 4 (Peeling) | `4:5` | WebP image or silent WebM + MP4 loop |
| `step-5-grading` | Lesson 3 · Step 5 (Grading and sorting) | `4:5` | WebP image or silent WebM + MP4 loop |
| `step-6-pack` | Lesson 3 · Step 6 (Pack and ship) | `4:5` | WebP image or silent WebM + MP4 loop |
| `palasa-hero` | Lesson 4 · Full-bleed Palasa hero | `16:9` | WebP image or silent WebM + MP4 loop |
| `founder` | Lesson 4 · Founder portrait (arch crop) | `4:5` | WebP image |
| `mixed-pile` | Lesson 5 · Before comparison ("MIXED") | `16:9` | WebP image |
| `graded-pile` | Lesson 5 · After comparison ("GRADED") | `16:9` | WebP image |
| `sloth` | Lesson quote companion (`sloth.webp`) | `1:1` | Transparent or feathered WebP (`<= 320px`) |
| `cheatsheet` | Downloadable card (`cheatsheet.png`) | `4:5` | PNG (`1080 × 1350`, shareable image) |

## Recommended Specs

- **Images:** `.webp` under **150 KB** each (except `cheatsheet.png` which is PNG for direct saving/sharing).
- **Video loops:** Silent `.webm` under **400 KB** (3–6 s seamless loop), paired with a matching `.mp4` fallback of the same base name (e.g. `step-3-shelling.webm` + `step-3-shelling.mp4`).
- **GIFs:** Discouraged — convert to silent `.webm` + `.mp4` whenever possible for smoother playback and smaller weight.
- **Matching comparison shots:** Export `mixed-pile.webp` and `graded-pile.webp` at the exact same dimensions (`16:9`) and camera height so the Lesson 5 slider aligns cleanly.
