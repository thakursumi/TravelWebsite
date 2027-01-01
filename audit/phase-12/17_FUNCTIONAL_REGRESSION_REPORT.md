# 17 — Functional & Regression Report

**Phase:** 12 of 16  
**Checks:** `npm run lint` **PASS** · `npm run typecheck` **PASS** · `npm run test` **PASS** (`8` files, `38/38` tests in `1.38s`) · `npm run build` **PASS** (`3.48s`)

## 1. Bundle Impact & Public Site Isolation

| Chunk | Size | Gzip | Notes |
| --- | --- | --- | --- |
| `index-BLINQ1nZ.js` | `359.24 kB` | `116.60 kB` | Minimal routing entry for `/q/:token` |
| `index-Cy8Sy7fP.css` | `173.38 kB` | `32.35 kB` | Public CSS unaffected |
| `QuotationPortalPage-Cue7tUBr.js` | `14.18 kB` | `4.19 kB` | Lazy-loaded strictly on `/q/:token` |
| `AdminApp-BgM4qGTR.js` | `112.41 kB` | `22.91 kB` | Lazy-loaded strictly on `/admin/*` |
| `AdminApp-BASRq37J.css` | `11.93 kB` | `2.96 kB` | Isolated admin stylesheet |

All existing unit suites (`travel.test.ts`, `filters.test.ts`, `packages.test.ts`, `planner.test.ts`, `itineraryPdf.test.ts`, `auth.test.ts`, `crm.test.ts`) passed alongside new `revenue.test.ts`.

## 2. Visual Polish Caught & Fixed During Phase 12

1. **Mobile line-item currency wrap (`portal-mobile-390.png`):** Added `whiteSpace: 'nowrap', flexShrink: 0` on line-item price `<strong>` inside `QuotationPortalPage.tsx` so `INR 90,000.00` stays cleanly on one line at `390px`.
2. **Semantic financial status pills (`admin-quotations-1440.png` / `admin-payments-1440.png`):** Added green (`accepted`, `captured`, `paid`), warm amber (`sent`, `viewed`, `revised`, `partially_paid`, `partially_refunded`), and muted red (`refunded`) styles in `src/styles/admin.css`.

## 3. Honest Deferred Items

- Live Razorpay `rzp_test_*` / `rzp_live_*` verification (blocked on account credentials).
- Formal GST tax invoices (blocked on verified entity/GSTIN config).
- Multi-line-item & inline multi-day itinerary editor inside `QuotationsView` drawer (API supports full arrays today; UI streamlined to primary item).
- Booking calendar view, revenue date-range filters & CSV export, and embedded destination photos in quotation PDFs.
- Public runtime catalog cutover (`VITE_API_BASE` + hosted persistent backend).
