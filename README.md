# THE ORIGINAL | From the Cashew Capital, Palasa

> **"Quality on our side, trust from yours."**

**The Original** is an authentic, luxury cashew brand founded by **CH Dhana Vardhan**, native to Palasa, Andhra Pradesh. Built with the conviction to share genuine Palasa-grown cashews across India with world-class packaging, elevated presentation, and uncompromised origin freshness.

---

## 🌾 The Palasa Provenance

Nestled where the Eastern Ghats meet the Bay of Bengal, Palasa’s mineral-dense red laterite soil, tropical humidity, and coastal sea breezes form an ancient microclimate celebrated as **India’s Cashew Capital**. 

Unlike mass commercial brands that sell 6-to-12-month-old warehouse cold storage stock coated with artificial stabilizers, **The Original** operates strictly on **factory-fresh, unaged stock**: freshly roasted, rigorously sorted, and sealed immediately at origin to preserve natural sweet oils and satisfying crunch.

---

## 🏆 The Master Curator / Relabeller Model

We are proud **selective relabellers and curators** rather than a single-factory processor:
1. **Multi-Factory Inspection**: We audit and evaluate lots across multiple processing units in the Palasa belt.
2. **Cherry-Picked Quality**: We select only the finest batches meeting strict caliber, moisture, and sweetness criteria.
3. **Master Hand-Sorting**: Every kernel is triple-sorted to guarantee uniform shape and zero scorched or broken pieces.
4. **Heritage Luxury Packaging**: Nitrogen-sealed, multi-layer aroma-barrier pouches designed to bring pride to Palasa on any festive or dining table.

---

## 🥜 Harvest Catalog & Signatures

### Whole & Split Calibers
- **Grade W180 (Jumbo King)**: The rarest and largest king cashew of Palasa. Rich ivory density and creamy mouthfeel. *(250g, 500g)*
- **Grade W240 (Standard Jumbo)**: Generously sized whole cashews with classic snap and coastal sweetness. *(250g, 500g)*
- **Grade W320 (Classic Benchmark)**: The timeless standard of Palasa harvests for everyday nourishment. *(250g, 500g)*
- **Palasa Raw Cashew Nuts / Skin Cashews (Pottu Pappu)**: Authentic unpeeled roasted cashews with protective skins intact. Nutty depth, extra crunch, and high natural fiber. *(250g, 500g)*
- **Grade JH & SJH (Clean Splits)**: Pristine split halves and small kernels for traditional sweets, curries, and culinary garnishing. *(250g, 500g)*

### Confectionery & Dry Fruits
- **Artisanal Chocolate Cashew & Badam**: Roasted Palasa cashews and California almonds coated in 55% dark chocolate. *(100g, 200g)*
- **Royal Mix Dry Fruit Selection**: 5-in-1 luxury blend of Almonds, Whole Cashews, Green Pistachios, Afghan Golden Raisins, and Chilean Walnuts. *(100g, 200g each)*
- **Gourmet Flavoured Cashew (Coming Soon)**: Peri Peri, Himalayan Pink Salt & Cracked Pepper infusions. *(100g, 200g)*

### Curated Value Combos (500g & 1kg)
- W320 + W240 Combo
- W320 + W180 Combo
- W240 + W180 Combo
- W320 + Palasa Raw Skin Cashews Combo
- W180 + Palasa Raw Skin Cashews Combo
- W240 + Palasa Raw Skin Cashews Combo
- W320 + JH/SJH Split Combo
- W240 + JH/SJH Split Combo
- W180 + JH/SJH Split Combo

---

## 💻 Tech Stack & Architecture

- **Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/), built with [Vite](https://vite.dev/)
- **Routing**: [React Router](https://reactrouter.com/) (client-side, per-page code splitting)
- **Data**: [TanStack Query](https://tanstack.com/query) against the `theoriginal-be` API; auth via [Better Auth](https://better-auth.com/) (email + password, Google, two-factor)
- **Linting**: ESLint (typescript-eslint, React Hooks, React Refresh)
- **Styling**: Pure Vanilla CSS (`src/index.css`) with curated design tokens (`--navy-deep`, `--gold-soft`, `--paper`, `--cream`)
- **Typography**: Single clean typeface family [Outfit](https://fonts.google.com/specimen/Outfit) via Google Fonts
- **Features**:
  - **Full-Screen Hero Video** with layered typography and direct actions.
  - **About Us Route (`/about`)** with Palasa drone footage, founder spotlight, and transparency manifesto.
  - **Products Catalog (`/products`)** with visual category tiles, sidebar filtering (search, categories, sizes, prices, sorting), dynamic size toggles, Add to Cart, and Buy Now.
  - **Cart & Checkout** — guest cart (merged on sign-in), coupons, saved addresses, COD or PhonePe online payment.
  - **Account (`/profile`)** — orders, cancellations, returns, addresses, wishlist, password, two-factor + backup codes, active sessions.
  - **Admin panel (`/admin`)** — orders/shipments, returns, cancellations, coupons, products & variants, inventory, reviews, customers, team, roles & permissions, store settings. Requires an admin account with two-factor on; sensitive actions ask for a fresh code.
  - **Contact Us Route (`/contact`)** with interactive inquiry form, direct WhatsApp integration, and embedded Google Maps iframe.

---

## 🚀 Getting Started Locally

```bash
npm install
cp .env.example .env.local   # point VITE_API_URL at the backend (theoriginal-be, default http://localhost:4000)
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The backend must allow this origin (`CORS_URL` / `CLIENT_URL` in its `.env`).

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend base URL |
| `VITE_MEDIA_URL` | Public base for product/review images (MinIO/S3/R2) |
| `VITE_RECAPTCHA_SITE_KEY` | reCAPTCHA v3 site key (leave empty in dev) |
| `VITE_ORDERS_OPEN` | `true` to accept orders |
| `VITE_PHONEPE_ENV` | `SANDBOX` or `PRODUCTION` (must match the backend) |
| `VITE_CF_ANALYTICS_TOKEN` | Optional Cloudflare Web Analytics token (cookie-free page views + Core Web Vitals) |

**Performance notes**
- The home hero is static HTML in `index.html` (outside the React root) so the headline paints before any JS. `src/components/Hero.tsx` only enhances it. Edit the hero copy in `index.html`.
- Fonts are self-hosted in `public/fonts`. The hero video loads after the page has finished loading and is skipped for Save-Data, 2G and reduced motion.
- The build writes `dist/_headers` (CSP, HSTS, caching) from `VITE_API_URL` / `VITE_MEDIA_URL`. See `vite.config.ts`.
- Online payment opens PhonePe's checkout.js in iframe mode (required by PhonePe), then confirms the result with the backend on `/payment/status`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript only |

> **Taking orders:** orders are paused by default. While paused, the home page shows a "not accepting orders" banner and every Add to cart / Buy now / Place order shows a "back soon" toast. Set `VITE_ORDERS_OPEN=true` (see `.env.example`, or your host's environment variables) and rebuild to reopen.

> **Deploying:** this is a single-page app. Configure your host to serve `index.html` for unknown paths (SPA fallback) so deep links like `/products/w180` work on refresh.

---

## 📍 Contact & Dispatch

- **Founder**: CH Dhana Vardhan
- **Dispatch Address**:  
  13/1/76, THE ORIGINAL  
  Little Angels School Straight, Tilak Nagar,  
  Kasibugga, Palasa, Andhra Pradesh 532222
- **Phone / WhatsApp**: [+91 9100267404](https://wa.me/919100267404)
- **Email**: [theoriginalcashews@gmail.com](mailto:theoriginalcashews@gmail.com)

---

&copy; The Original Cashew Co. All rights reserved. Sourced & packed with pride in Palasa, India.
