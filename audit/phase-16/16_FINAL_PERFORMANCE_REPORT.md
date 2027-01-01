# 16 — Final Performance Report

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

## 1. Production Bundle Footprint (`dist/assets/`)

| Asset | Size | Gzipped |
| --- | :---: | :---: |
| `index.html` | `2.81 kB` | `0.87 kB` |
| `index-*.js` (app shell) | `90.59 kB` | `27.17 kB` |
| `react-vendor-*.js` | `163.92 kB` | `53.52 kB` |
| `motion-vendor-*.js` | `122.62 kB` | `40.96 kB` |
| `Home-*.js` | `18.32 kB` | `6.30 kB` |
| `AdminApp-*.js` (lazy) | `112.82 kB` | `23.10 kB` |
| `QuotationPortalPage-*.js` (lazy) | `14.59 kB` | `4.36 kB` |
| `index-*.css` | `173.69 kB` | `32.44 kB` |

*(Retains Phase 14's `-75.5%` app-shell reduction from `370.25 kB → 90.59 kB` and Phase 13's `-86.6%` mobile hero transfer reduction + `10.83 MB` PNG bloat removal.)*

## 2. Measured Lab Metrics (Local Loopback — **Not** Throttled 4G / **Not** CrUX Field Data)

| Metric | Cold Baseline (Phase 14, `/`) | Warm Check (Phase 15, `/`) | Target |
| --- | :---: | :---: | :---: |
| TTFB | `2 ms` | `0 ms` | `< 800 ms` |
| FCP | `288 ms` | `72 ms` | `< 1.8 s` |
| LCP | `424 ms` | `72 ms` | `<= 2.5 s` |
| CLS | `0.0215` | `0` | `<= 0.10` |
| API GET medians (`publicCatalog`) | `0.49–2.61 ms` | — | Indexed (`7/7` plans) |

## 3. Caching & Remaining Performance Limitations
- `Cache-Control`: `immutable` (`1 yr`) on `/assets/*`, `30d` on `/images/responsive/*`, `7d` on `/images/*`, `60s + SWR 300s` on public catalog GETs, **`no-store`** on `/api/auth`, `/api/admin`, `/api/portal`, `/api/webhooks`, `/admin*`, `/q/*`.
- **No Lighthouse scores fabricated:** `lighthouse` CLI is absent and Phases 02–16 are not yet live on Vercel. Run Lighthouse CI (mobile throttled 4G) & CrUX monitoring after live deployment.
- **WebP/AVIF transcoding pending:** `sips` cannot encode WebP (`Error 13`); JPEG `srcSet` (`640w`/`1024w`) ships today.
