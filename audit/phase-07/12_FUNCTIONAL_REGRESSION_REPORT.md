# 12 — Functional Regression Report

**Phase:** 07 of 16  
**Final Verification:** 2027-01-01 (`task-634` full QA + `task-650` post-polish rebuild & screenshot check)

## 1. Test & Build Summary

| Check | Result |
| --- | --- |
| `npm run lint` (`task-650`) | **PASS** (`0` errors, `0` warnings) |
| `npm run test` (`task-650`, Vitest `2.1.9`) | **PASS** (`4` files, **`20/20`** tests: `filters` 6, `travel` 6, `packages` 6, `itineraryPdf` 2 across all 18 packages) |
| `npm run check:assets` (`task-634`) | **PASS** (`26/26` paths in `travel.ts`; `38` local files) |
| `npm run build` (`task-650`) | **PASS** (`2.35s`, `0` TS errors, `51` sitemap URLs) |
| Playwright Phase 07 E2E ([phase-07-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-07/results/phase-07-qa.json)) | **PASS** (`18/18` routes, `0` broken images, lightbox pass, itinerary expand/collapse pass, `2` real PDF downloads verified, isolated SQLite enquiry persistence verified, wishlist pass, `22/22` viewports, `0` overflows, `0` console/page errors) |
| Visual PDF inspection | **PASS** (both pages of `aurelia-romantic-bali-escape-itinerary.pdf` rendered and checked) |
| Post-polish check (`task-650`) | **PASS** (`0` errors, `overflow390: false`) |

## 2. Production Bundle Output (`task-650`)

| Chunk | Raw Size | Gzip Size |
| --- | --- | --- |
| `dist/index.html` | `1.44 kB` | `0.62 kB` |
| `dist/assets/index-Gwzy01ZD.css` | `157.29 kB` | `30.06 kB` |
| `dist/assets/DestinationsPage-DXhygtfh.js` | `8.85 kB` | `2.86 kB` |
| `dist/assets/PackageMarketplaceCard-D7euRJhA.js` | `9.14 kB` | `3.37 kB` |
| `dist/assets/DestinationDetailPage-CqSrmsWf.js` | `13.12 kB` | `4.43 kB` |
| `dist/assets/destinationExtras-CIj5jR5h.js` | `23.08 kB` | `8.21 kB` |
| `dist/assets/Home-DlVeSVgg.js` | `25.69 kB` | `9.15 kB` |
| `dist/assets/PackagesPage-DjsSpj9s.js` | `28.60 kB` | `8.82 kB` |
| `dist/assets/PackageDetailPage-DHo-aBLZ.js` | `37.65 kB` | `12.96 kB` |
| `dist/assets/Pages-foB-ZUIB.js` | `155.22 kB` | `43.97 kB` |
| `dist/assets/index-D37sY3C3.js` | `356.04 kB` | `115.39 kB` |

*(Bonus code-splitting gain: Vite automatically extracted `destinationExtras` and `PackageMarketplaceCard` into shared lazy chunks reused across Phases 05–07.)*

## 3. Package-by-Package Verification (`18 / 18 PASS`)

Every slug in `phase-07-qa.json` passed direct load, `H1`, `3` JSON-LD blocks, `og:image`/`twitter:image`, breadcrumb, exact `dayCount`, `routeStops >= 2`, `faqCount >= 4`, `3` related cards, `0` broken images, and `/plan-your-trip?destination=<id>` link:

`romantic-bali-escape` (`6D`), `swiss-alpine-discovery` (`8D`), `japan-in-bloom` (`9D`), `maldives-private-paradise` (`5D`), `royal-rajasthan-retreat` (`8D`), `enchanting-kashmir` (`7D`), `dubai-luxe-experience` (`5D`), `kerala-slow-living` (`7D`), `amalfi-by-the-sea` (`7D`), `paris-at-your-pace` (`5D`), `thailand-island-notes` (`7D`), `vietnam-between-the-bays` (`8D`), `singapore-city-garden` (`4D`), `goa-slow-coast` (`5D`), `ladakh-open-skies` (`8D`), `andaman-blue-hour` (`6D`), `santorini-white-and-blue` (`6D`), `new-zealand-southern-light` (`10D`).

## 4. Files Created & Modified in Phase 07

**Created:** `src/lib/itineraryPdf.ts`, `src/lib/itineraryPdf.test.ts`, `src/data/packageRoutes.ts`, `src/pages/PackageDetailPage.tsx`, `src/styles/phase07.css`, `audit/phase-07/01_…12_.md`, `audit/phase-07/results/phase-07-qa.json`, `audit/phase-07/results/aurelia-romantic-bali-escape-itinerary.pdf`, `audit/phase-07/screenshots/` (`6` PNGs).

**Modified:** `src/components/EnquiryForm.tsx` (`packageTitle`), `src/styles.css` (`@import './styles/phase07.css';`), `src/App.tsx` (lazy import switched to `./pages/PackageDetailPage`).

## 5. Remaining Limitations

- **Deployment:** `vercel` CLI absent locally; live Vercel has not yet received Phases 02–07 changes.
- **Map provider:** No Google Maps/Mapbox key configured; honest ordered route progression used instead of a fake interactive map.
- **Confirmed properties & pricing engine:** Hotel names, real room occupancy calculators, live availability, transactional email/CRM, and payment checkout remain unimplemented (Phases 09–12).
- **SEO prerendering:** Non-JS social scrapers still require build-time prerendering (Phase 15).
- **Legacy dead exports:** `Pages.tsx` still retains unused `DestinationsPage`, `DestinationDetailPage`, `PackagesPage`, and `PackageDetailPage` exports (other routes like `PlannerPage`, `NotFoundPage` remain active).
- **Media & security backlog:** `4` unused hero PNG originals (`~10.83 MB`), gallery reuse, `check-assets.ts` extension to `destinationExtras.ts`, and `20` npm audit advisories remain open.
