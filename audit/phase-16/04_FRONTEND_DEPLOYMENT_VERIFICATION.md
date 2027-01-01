# 04 — Frontend Deployment Verification

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys  
**Current Live URL:** `https://travel-website-roan-seven.vercel.app/`

---

## 1. Live Vercel Audit (Read-Only `curl -sI`, Executed 2027-01-01)

| Live Path | HTTP Status | `Content-Type` | `Strict-Transport-Security` | `X-Robots-Tag` / `CSP` | Reality Check |
| --- | :---: | --- | --- | :---: | --- |
| `/` | `200` | `text/html; charset=utf-8` | `max-age=63072000; includeSubDomains; preload` | **Absent** | Stale Phase 01 deploy (`b687de1f`) |
| `/plan-your-trip` | **`404`** | `text/plain; charset=utf-8` | Present | Absent | `vercel.json` **not deployed yet!** |
| `/privacy` | **`404`** | `text/plain; charset=utf-8` | Present | Absent | `vercel.json` **not deployed yet!** |
| `/admin` | **`404`** | `text/plain; charset=utf-8` | Present | Absent | `vercel.json` **not deployed yet!** |
| `/robots.txt` | `200` | `text/plain; charset=utf-8` | Present | N/A | Old Phase 01 file |
| `/sitemap.xml` | `200` | `application/xml` | Present | N/A | Old Phase 01 file |

**Status:** **NOT DEPLOYED** — `vercel` CLI is absent in this environment, no Vercel/GitHub plugins are connected, and `102` local Phase 02–16 files remain uncommitted pending owner approval.

---

## 2. Local Production Build Readiness ([vercel.json](file:///Users/sumitthakur/Documents/TravelWebsite/vercel.json))

- **Framework:** `vite` · **Build:** `npm run build` · **Output:** `dist` · **Trailing slash:** `false`
- **SPA Rewrite:** Excludes `/api/`, `/assets/`, `/images/`, `/icons/`, `robots.txt`, `sitemap.xml`, `favicon.svg`, `favicon.ico` → routes all public/admin/portal routes to `/index.html`.
- **Headers configured:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `HSTS`, `Content-Security-Policy` (Razorpay-compatible), `immutable` caching on `/assets/`, `30d` on `/images/responsive/`, `7d` on `/images/`, and **`X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store`** on `/admin`, `/admin/(.*)`, `/q/(.*)` (plus `noindex` on `/api/(.*)`).
- **Exact Deployment Note:** Before deploying split frontend/backend, either (a) add a Vercel rewrite for `/api/:path*` → `https://<backend-host>/api/:path*` (recommended, same-origin!) OR (b) set `VITE_API_BASE`, add exact backend origin to CSP `connect-src`, and set `COOKIE_SAMESITE=none` on backend.

---

## 3. Owner Steps to Deploy Frontend to Vercel

1. Review & approve commit/push of Phases 02–16 to `main` on `https://github.com/thakursumi/TravelWebsite.git` (or deploy via Vercel CLI after `npm i -g vercel && vercel login`).
2. Confirm Vercel Project Settings: Framework `Vite`, Build Command `npm run build`, Output Directory `dist`, `SITE_URL=https://travel-website-roan-seven.vercel.app` (or custom domain).
3. Deploy production and re-run `curl -sI` on `/`, `/plan-your-trip`, `/privacy`, `/admin`, `/robots.txt`, `/sitemap.xml` expecting **`200`** on all routes plus CSP & `X-Robots-Tag: noindex, nofollow` on `/admin` and `/q/*`.
