# Phase 02 — 02 Route Verification Matrix

**Config Implemented:** [vercel.json](file:///Users/sumitthakur/Documents/TravelWebsite/vercel.json) (`trailingSlash: false`, SPA rewrite excluding `/api/`, `/assets/`, `/images/`, `/icons/`, `robots.txt`, `sitemap.xml`, `favicon.svg`, `favicon.ico`).  
**Sitemap Updated:** [scripts/generate-sitemap.ts](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/generate-sitemap.ts) default origin changed from `http://localhost:5174` to `https://travel-website-roan-seven.vercel.app` (env-overridable via `SITE_URL`). Regenerated `public/sitemap.xml` (**51 URLs**, now including `/destinations/santorini`) and `public/robots.txt`.

| Route | Router Pattern | Vercel Rewrite Match? | Local Prod Express Status | Direct / Refresh / Back / Forward | Status |
| --- | --- | --- | --- | --- | --- |
| `/` | `/` | Base static | `200` | Verified | **PASS** |
| `/destinations` | `/destinations` | YES -> `/index.html` | `200` | URL filters persist on reload | **PASS** |
| `/destinations/:slug` (18 slugs incl. `santorini`) | `/destinations/:slug` | YES -> `/index.html` | `200` | Dynamic title & metadata | **PASS** |
| `/packages` | `/packages` | YES -> `/index.html` | `200` | History Back/Forward verified | **PASS** |
| `/packages/:slug` (18 slugs incl. `santorini-white-and-blue`) | `/packages/:slug` | YES -> `/index.html` | `200` | Dynamic metadata & lightbox | **PASS** |
| `/plan-your-trip` | `/plan-your-trip` | YES -> `/index.html` | `200` | Step & draft persist; `?destination=` works | **PASS** |
| `/experiences` | `/experiences` | YES -> `/index.html` | `200` | `?style=` normalized | **PASS** |
| `/about` | `/about` | YES -> `/index.html` | `200` | Verified | **PASS** |
| `/journal` | `/journal` | YES -> `/index.html` | `200` | Verified | **PASS** |
| `/journal/:slug` (6 slugs) | `/journal/:slug` | YES -> `/index.html` | `200` | Verified | **PASS** |
| `/contact` | `/contact` | YES -> `/index.html` | `200` | Verified | **PASS** |
| `/privacy` | `/privacy` | YES -> `/index.html` | `200` | Footer `<Link>` SPA nav verified | **PASS** |
| `/does-not-exist-404` | `*` | YES -> `/index.html` | `200` (renders `NotFoundPage`) | Original Aurelia 404 UI | **PASS** |
| `/api/health`, `/api/enquiries` | Bypass SPA | **NO** (excluded!) | API JSON `200` / `404` | Protected from HTML fallback | **PASS** |
| `/assets/*`, `/images/*`, `/icons/*`, `/favicon.ico`, `/favicon.svg`, `/robots.txt`, `/sitemap.xml` | Bypass SPA | **NO** (excluded!) | Static `200` (missing assets 404 properly) | `/favicon.ico` verified `200` | **PASS** |

> **Verification Caveat:** Because `vercel` CLI is not installed in this environment, live Vercel preview deployment could not be executed. Once `vercel.json` is deployed to a Vercel Preview URL, re-run `APP_URL=<preview-url> npm run test:e2e` and confirm HTTP `200` on `/plan-your-trip` and `/privacy`.
