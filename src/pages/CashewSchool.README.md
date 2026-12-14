# Cashew School (`/cashew-school`) — Editing & Media Guide

Cashew School is an interactive 7-lesson experience built from a single content config (`src/config/school.content.ts`) with reusable media slots and existing components (`<KnowYourSizes />` and `<DeliveryRoute />`).

## Files

- **Content Config:** `src/config/school.content.ts` (`SCHOOL`, `CHEATSHEET`, `SCHOOL_META`)
- **Page Component:** `src/pages/CashewSchool.tsx`
- **Section Components:**
  - `src/components/school/MediaSlot.tsx` — video-first / image-fallback media resolver with designed gold-hairline placeholders
  - `src/components/school/SlothQuote.tsx` — lesson quote with optional `/school/sloth.webp`
  - `src/components/school/ComparisonSlider.tsx` — touch, mouse, and keyboard reveal slider (Lesson 3 Step 4 & Lesson 5)
  - `src/components/school/LessonPicker.tsx` — Lesson 2 interactive grade picker
  - `src/components/school/LessonTreeSteps.tsx` — Lesson 3 pinned 6-step scroll stage (desktop) / vertical timeline (mobile, low-end, reduced-motion)
  - `src/components/school/CheatSheetCard.tsx` — shareable/downloadable cheat sheet card
- **Styles:** `src/styles/cashew-school.css`
- **Media Directory:** `public/school/README.md`

## 1. Editing Copy

All lesson titles, body copy, sloth quotes, steps, checklist points, CTA links, and cheat sheet lines live in `src/config/school.content.ts`.

## 2. Enabling Lesson 2 Picker Copy (`"TO CONFIRM"`)

Fields set to `"TO CONFIRM"` (currently `SCHOOL.lessons[1].body` and `SCHOOL.picker.options[].why`) are automatically hidden on the live page, and rendered as dashed dev badges only when `?debug=1` is appended to the URL (`/cashew-school?debug=1`).

To publish Lesson 2's descriptions:
1. Open `src/config/school.content.ts`.
2. Replace `"TO CONFIRM"` in `SCHOOL.lessons[1].body` and each `SCHOOL.picker.options[].why` entry with your confirmed copy.
3. They will immediately render in Lesson 2 without touching any component code.

## 3. Adding Photos & Silent Video Loops

Drop assets into `public/school/` using the exact base names in `public/school/README.md` (for example `step-1-tree.webp`, `palasa-hero.webp`, `founder.webp`, `mixed-pile.webp`, `graded-pile.webp`, `sloth.webp`, `cheatsheet.png`).

- `<MediaSlot />` checks `.webm`/`.mp4` first (skipped on low-end / Save-Data devices and `prefers-reduced-motion`), then `.webp`/`.jpg`/`.png`/`.gif`, and falls back cleanly to a framed gold-hairline placeholder whenever a file is absent.
- Adding `/school/cheatsheet.png` automatically switches the **Save the cheat sheet** button from Web Share / link copy to direct PNG download.
