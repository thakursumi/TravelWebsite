# 10 — Functional Regression Report

**Phase:** 05 of 16  
**Final Verification Run:** 2027-01-01 (`task-430` full QA + `task-488` post-polish rebuild & check)

## 1. Automated Build & Test Checks

| Check | Command | Result |
| --- | --- | --- |
| ESLint | `npm run lint` | **PASS** (`0` errors, `0` warnings) |
| Unit tests | `npm run test` (Vitest `2.1.9`) | **PASS** (`2` files, **`12/12`** tests — `filters.test.ts` 6/6, `travel.test.ts` 6/6 incl. new `destinationExtras` test) |
| Asset integrity | `npm run check:assets` | **PASS** (`26/26` referenced paths exist in `src/data/travel.ts`; `38` total local image files) |
| Sitemap + TypeScript + Vite build | `npm run build` | **PASS** (`2.05s`, `0` TS errors, `51` sitemap URLs) |
| Playwright Phase 05 E2E | `task-430` (`audit/phase-05/results/phase-05-qa.json`) | **PASS** (`18` destinations, `catalogueFiltersPass: true`, `mobileFilterSheetPass: true`, `lightboxPass: true`, `33/33` viewports, `0` overflows, `0` console errors, `0` page errors) |
| Post-polish smoke check | `task-488` (`/destinations` @ `320/390/1440px`) | **PASS** (`0` errors, `0` overflows, `18` two-row metadata cards) |

## 2. Production Bundle Output (`task-488`)

| Chunk | Raw Size | Gzip Size |
| --- | --- | --- |
| `dist/index.html` | `1.44 kB` | `0.63 kB` |
| `dist/assets/index-YVX3VuTD.css` | `125.55 kB` | `25.25 kB` |
| `dist/assets/map-pin-DNO5SZ7N.js` | `0.43 kB` | `0.33 kB` |
| `dist/assets/clock-3-Dpb1vYPn.js` | `1.25 kB` | `0.50 kB` |
| `dist/assets/DestinationsPage-D3UraUTi.js` | `9.50 kB` | `3.12 kB` |
| `dist/assets/Home-BuRyiMlL.js` | `25.69 kB` | `9.15 kB` |
| `dist/assets/DestinationDetailPage-BpDKQmGL.js` | `36.08 kB` | `12.36 kB` |
| `dist/assets/Pages-BjzKBv8P.js` | `155.12 kB` | `43.94 kB` |
| `dist/assets/index-B_CPj65z.js` | `355.31 kB` | `115.10 kB` |

## 3. Files Created & Modified in Phase 05

**Created:**
- `src/data/destinationExtras.ts`
- `src/pages/DestinationsPage.tsx`
- `src/pages/DestinationDetailPage.tsx`
- `src/styles/phase05.css`
- `audit/phase-05/01_DESTINATION_MODULE_AUDIT.md` … `10_FUNCTIONAL_REGRESSION_REPORT.md`
- `audit/phase-05/results/phase-05-qa.json`
- `audit/phase-05/screenshots/` (`7` PNGs: `destinations-catalogue-1440.png`, `destinations-cards-1440.png`, `destination-bali-hero-1440.png`, `destination-bali-season-1440.png`, `destination-italy-1440.png`, `destination-santorini-1440.png`, `destinations-mobile-sheet-390.png`)

**Modified:**
- `src/types/index.ts` (`DestinationPracticalInfo`)
- `src/components/Shared.tsx` (`useSEO` with `og:image`/`twitter:image`/JSON-LD; `DestinationCard` `showMeta` with 2-row metadata alignment)
- `src/styles.css` (`@import './styles/phase05.css';`)
- `src/styles/phase05.css` (polish: glass button contrast on bright hero photos + 2-row card metadata layout)
- `src/App.tsx` (lazy imports pointing to modular `DestinationsPage` & `DestinationDetailPage`)
- `src/data/travel.test.ts` (`destinationExtras` completeness test)

## 4. Prior Phase Preservation

- **Phase 02:** `vercel.json`, `.gitignore`, `.env.example`, `ErrorBoundary.tsx`, canonical `src/lib/filters.ts`, hardened Express API, `santorini` mapping, and `verifiedSocialLinks: []` remain untouched.
- **Phase 03:** `tokens.css`, `base.css`, `motion.ts`, `ToastProvider`, UI kit (`Breadcrumb`, `FilterChip`, `Tabs`, etc.) remain intact and reused.
- **Phase 04:** `Header.tsx` mega menus, `Footer.tsx`, `Home.tsx`, `phase04.css`, and `public/images/editorial/*.jpg` remain intact.

## 5. Remaining Limitations & Backlog

1. **Deployment:** `vercel` CLI is not installed locally; live Vercel (`https://travel-website-roan-seven.vercel.app/`) still needs preview/production deployment to serve `vercel.json` and Phases 02–05 changes.
2. **Backend / Admin / CMS:** No `/api/destinations`, database-backed catalogue, admin panel, account-synced wishlist, email delivery, quotations, bookings, or payments exist yet (Phases 07–12).
3. **Security advisories:** `20` npm audit advisories remain open (`4` critical dev, `3` high, `13` moderate) pending approved major dependency upgrades (`vite`, `vitest`, `react-router-dom`, `zod`).
4. **Media & performance:** `4` unused hero PNG originals (`~10.83 MB`), secondary gallery photo reuse (`7` shared files across `54` slots), portrait crops, and responsive WebP/AVIF `srcset` remain scheduled for Phase 13.
5. **SEO prerendering:** `og:image` and JSON-LD are injected client-side via `useSEO()`; non-JS social crawlers require build-time prerendering/edge meta injection (Phase 15).
6. **Dead code & repo hygiene:** Legacy `DestinationsPage` / `DestinationDetailPage` exports remain unused in `src/pages/Pages.tsx` (do not delete `NotFoundPage` export); `node_modules/` (`15,702` files) and `dist/` (`46` files) remain git-tracked from the original repo commit.
7. **Unverified areas:** Physical iOS/Android devices and live production Vercel edge routing were not testable inside this local environment.
