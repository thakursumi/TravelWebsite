# 06 — Performance Audit

**Measurement Method:** Isolated local production build (`dist/` served via Express `NODE_ENV=production` on `127.0.0.1:3098`) measured with headless Chromium (Playwright, `1440×900`, `deviceScaleFactor: 1`, cold context, full page scroll).  
**Important Caveat:** Local loopback TTFB (`6 ms`) does **not** reflect real-world mobile 4G/CDN latency, and no fabricated Lighthouse performance scores are reported. Live Chrome DevTools Lighthouse snapshot audits returned **Accessibility `96`**, **Best Practices `100`**, **SEO `100`**, **Agentic Browsing `100`** on both desktop (`1440px`) and mobile (`375×812`) — snapshot mode does not emit a numeric Performance score.

Machine-readable source: [performance-seo-audit.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/results/performance-seo-audit.json)

---

## 1. Measured Core Web Vitals & Load Telemetry (Homepage, Local Prod)

| Metric | Measured Value | Target (Good) | Status | Root Cause / Notes |
| --- | --- | --- | --- | --- |
| **LCP** (local loopback) | `448 ms` (`<img>` `amalfi-coast.jpg`, 660 kB) | ≤ 2,500 ms (4G) | **AT RISK** on mobile 4G | 660 kB unoptimized JPEG preload; on 1.6 Mbps 4G alone this image takes ~3.3 s before decode! |
| **CLS** | **`0.3829`** | ≤ 0.10 | **POOR (P1)** | Fails Good threshold by **3.8×**! Triggered by layout shifts during initial animation/font swap (`Cormorant Garamond` / `Manrope`) and unsized `<img>` elements (no `width`/`height`/`aspect-ratio` attributes!) |
| **FCP** (local loopback) | `324 ms` | ≤ 1,800 ms | PASS locally / AT RISK | Render-blocking external Google Fonts stylesheet (`<link rel="stylesheet">`) |
| **TTFB** (local loopback) | `6 ms` | ≤ 800 ms | Local only | Must be benchmarked on Vercel edge CDN in real network |
| **INP** | **Not measured** | ≤ 200 ms | Unverified | Requires real interaction field telemetry / CrUX / Lighthouse trace |
| **Total homepage transfer** | **`7,918,687 B` (~7.55 MB!)** | ≤ 1.5–2.0 MB | **CRITICAL (P1)** | 23 resources; **~7.3 MB is uncompressed-resolution JPEGs (1600–1672 px wide)** |
| **Total DOM nodes** | `772` | ≤ 1,500 | PASS | Lightweight DOM |

---

## 2. JavaScript & CSS Bundle Sizes (`vite build`)

| Asset | Raw Size | Gzip Size | Notes |
| --- | --- | --- | --- |
| `index-BCx92--v.js` | `334.67 kB` | `109.11 kB` | Contains React, ReactDOM, React Router, **Framer Motion**, and **entire `travel.ts` dataset** (imported via `Shared.tsx`) |
| `Pages-DFADN1is.js` | `147.20 kB` | `41.15 kB` | **Monolithic chunk** bundling all 11 non-home pages + `react-hook-form` + `zod` + `EnquiryForm` |
| `index-CiULX3qz.css` | `85.96 kB` | `18.04 kB` | Tailwind base + 80.5 kB handwritten CSS (contains potential unused rules; check Tailwind purges) |
| `Home-CsBIbw0t.js` | `15.60 kB` | `5.05 kB` | Good small route chunk |
| `arrow-left-CS5GALaS.js` | `0.33 kB` | `0.26 kB` | Tiny icon chunk |
| **Total JS + CSS** | **`583.76 kB`** | **`173.61 kB`** | Reasonable raw baseline; route-splitting `Pages.tsx` will drop non-form page payloads drastically |
| **`dist/images/`** | **`23 MB`** | N/A | **Includes 10.8 MB of completely unused PNG files (`public/images/hero/*.png`)!** |

---

## 3. Top 12 Heaviest Homepage Network Requests

| Resource | Type | Decoded Size | Issue |
| --- | --- | --- | --- |
| `/images/destinations/italy.jpg` | `img` | `848.7 kB` | 1600×2409 portrait photo loaded for a **203×200 px** Travel Diary tile! |
| `/images/experiences/maldives-lagoon.jpg` | `img` | `722.1 kB` | 1600×2000 portrait photo for small diary tile |
| `/images/hero/swiss-alps.jpg` | `img` | `691.2 kB` | 1672×941 JPEG; no WebP/AVIF, no `srcset` |
| `/images/hero/amalfi-coast.jpg` | `link` preload | `660.4 kB` | 1672×941 JPEG; preloaded even on non-home routes (`index.html` line 10)! |
| `/images/hero/bali-resort.jpg` | `img` | `563.1 kB` | Loaded on homepage for card thumbnails too |
| `/images/hero/maldives-overwater.jpg` | `img` | `549.0 kB` | Loaded on homepage for card thumbnail |
| `/images/destinations/kyoto.jpg` | `img` | `439.7 kB` | Reused in 5 homepage slots (single fetch cached, but oversized for cards/diary) |
| `/images/destinations/ladakh.jpg` | `img` | `439.1 kB` | 1600×1067 landscape cropped to 203×236 portrait diary tile |
| `/images/experiences/romantic-dining.jpg` | `img` | `421.1 kB` | 1600×1067 used in small 306×250 style tile |
| `/images/experiences/beach-resort.jpg` | `img` | `419.6 kB` | 1600×1600 square in 306×250 tile |
| `/images/experiences/boutique-hotel.jpg` | `img` | `419.0 kB` | 1600×1067 |
| `/images/experiences/travel-journal.jpg` | `img` | `370.5 kB` | 1600×1067 |

---

## 4. Additional Performance Findings

1. **Global Hero Preload Waste:** [index.html#L10](file:///Users/sumitthakur/Documents/TravelWebsite/index.html#L10) unconditionally preloads `/images/hero/amalfi-coast.jpg` (660 kB) on **every single route** (`/privacy`, `/contact`, `/packages`, `/plan-your-trip`) — wasting bandwidth and triggering browser unused-preload warnings on non-home pages.
2. **No Responsive Images (`srcset` / `sizes` / `<picture>`):** `0 / 31` homepage images have `srcset` or `sizes`. All images serve 1600–1672 px desktop originals to 320 px mobile phones!
3. **Zero Modern Image Formats:** 0 WebP, 0 AVIF. Converting to AVIF/WebP + responsive widths (`480w`, `800w`, `1200w`, `1600w`) will realistically cut homepage transfer from **7.55 MB -> < 1.2 MB** (>80% reduction).
4. **Delayed Above-the-Fold Hero Reveal:** [Home.tsx#L23](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Home.tsx#L23) animates `motion.div` eyebrow (`delay: 0.12`), `motion.h1` (`delay: 0.2, duration: 0.7`), `motion.p` (`delay: 0.32, duration: 0.65`), and `motion.div.hero-ctas` (`delay: 0.42, duration: 0.55`). Users on `320px/390px/768px` see blank/faded headlines & missing CTAs for ~1 full second after load (confirmed directly in `home-320.png`, `home-390.png`, `home-768.png`!).
5. **No `width` / `height` or `decoding="async"` on `<img>`:** Contributes to CLS and layout thrashing.
6. **External Render-Blocking Google Fonts:** Fonts loaded remotely from `fonts.googleapis.com`; self-hosting subsetted `.woff2` fonts with `font-display: swap` + metric-matched fallback prevents FOIT/CLS and external DNS round-trips.
7. **Inline Component Remount:** `FilterControls` inside `PackagesPage` ([Pages.tsx#L30](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx#L30)) is redefined on every render, causing unnecessary DOM unmount/remount of filter selects.
8. **Missing Cache Headers on Static Vercel Deploy / Missing Immutable Fingerprinting for Images:** Express sets `maxAge: '1h'` for non-`/assets/` files (so images re-validate every hour). Adding `Cache-Control` rules in `vercel.json` / CDN and content-hashed filenames improves repeat loads.
9. **Heavy Animation Consideration:** `Home.tsx` `Hero` runs `AnimatePresence` crossfade with `scale: 1.025 -> 1` on 1672×941 photos; keeping `transform`/`opacity` only is GPU-friendly, **but** adding `will-change` selectively and dropping initial mount opacity delay on LCP headline/CTAs dramatically improves perceived speed.

---

## 5. Measurable Optimization Targets (Phase 13)

| Metric | Current Baseline | Target |
| --- | --- | --- |
| Homepage total transfer | `7.55 MB` (local) | **≤ 1.5 MB** desktop, **≤ 800 kB** mobile |
| CLS | `0.383` | **≤ 0.05** |
| LCP (simulated mobile 4G) | Unmeasured (at risk >3s) | **≤ 2.2 s** |
| `srcset` / WebP+AVIF coverage | `0%` | **100%** of photographic `<img>` |
| `dist/images/` unused PNGs | `10.8 MB` | **`0 B`** (move originals to `/design-assets` outside `public/`) |
| Non-home route JS chunk | `147.2 kB` monolithic | **≤ 25 kB** per route chunk |
| Above-the-fold hero H1 initial opacity | `0` (delayed 0.9s) | **`1`** immediately on SSR/first paint |
| Fonts | Remote Google Fonts | Self-hosted WOFF2 + fallback `size-adjust` |
