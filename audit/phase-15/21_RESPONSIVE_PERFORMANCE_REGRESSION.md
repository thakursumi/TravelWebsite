# 21 — Responsive & Performance Regression Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

---

## 1. 11-Viewport Responsive Regression Sweep ([phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json))

Tested in headless Chromium across **`320×740`, `360×780`, `375×812`, `390×844`, `414×896`, `768×1024`, `1024×768`, `1280×720`, `1440×900`, `1920×1080`, `2560×1440`**:

| Route | Viewports Tested | Horizontal Overflows (`> 1px`) | Result |
| --- | :---: | :---: | :---: |
| `/` | `11` | **`0`** | **PASS** |
| `/destinations` | `11` | **`0`** | **PASS** |
| `/packages` | `11` | **`0`** | **PASS** |
| `/packages/romantic-bali-escape` | `11` | **`0`** | **PASS** |
| `/plan-your-trip` | `11` | **`0`** | **PASS** |
| `/admin` | `11` | **`0`** | **PASS** |
| **Total** | **`66`** | **`0`** | **PASS** |

*(Phase 12 separately verified `/q/:token` across `10` viewports `320–1920px` with `0` overflow; Phase 14 verified `a11y` landmarks & instant-snap Skip Link at `top: 12px`.)*

---

## 2. Performance Bundle & Timing Regression (Phase 14 → Phase 15)

### Build Bundle Sizes (`dist/assets/`)

| Chunk | Phase 14 | Phase 15 | Delta |
| --- | :---: | :---: | :---: |
| `index.html` | `2.18 kB` (approx) | **`2.81 kB`** (`0.87 kB` gz) | `+0.63 kB` (static OG/Twitter/`WebSite`+`Organization` JSON-LD) |
| App Shell `index-*.js` | `90.59 kB` (`27.18 kB` gz) | **`90.59 kB`** (`27.17 kB` gz) | **`0.00 kB`** |
| `react-vendor-*.js` | `163.92 kB` (`53.52 kB` gz) | **`163.92 kB`** (`53.52 kB` gz) | **`0.00 kB`** |
| `motion-vendor-*.js` | `122.62 kB` (`40.96 kB` gz) | **`122.62 kB`** (`40.96 kB` gz) | **`0.00 kB`** |
| `Home-*.js` | `18.32 kB` (`6.30 kB` gz) | **`18.32 kB`** (`6.30 kB` gz) | **`0.00 kB`** |
| `AdminApp-*.js` | `112.48 kB` (`22.94 kB` gz) | **`112.82 kB`** (`23.10 kB` gz) | `+0.34 kB` (`noindex` + title effect) |
| `QuotationPortalPage-*.js` | `14.25 kB` (`4.23 kB` gz) | **`14.59 kB`** (`4.36 kB` gz) | `+0.34 kB` (`noindex` + title effect) |
| `index-*.css` | `173.69 kB` (`32.44 kB` gz) | **`173.69 kB`** (`32.44 kB` gz) | **`0.00 kB`** |
| Build Duration | `6.42s` | **`4.87s`** | Faster |

### Local Loopback Chromium Timing (`1440×900`, warm server — **not** throttled 4G / **not** CrUX field data)

| Route | TTFB | FCP | LCP | CLS | DOM Ready |
| --- | :---: | :---: | :---: | :---: | :---: |
| `/` (Phase 15 warm-cache note) | `0 ms` | `72 ms` | `72 ms` | **`0`** | `7 ms` |
| `/packages` (Phase 15 warm-cache note) | `1 ms` | `52 ms` | `88 ms` | **`0`** | `24 ms` |
| *Reference Phase 14 cold `/` baseline* | *`2 ms`* | *`288 ms`* | *`424 ms`* | *`0.0215`* | — |

> [!NOTE]
> Phase 15 timings were measured after the 51-route sitemap pass inside the same Chromium browser context (warm HTTP cache), explaining faster `72 ms` vs cold Phase 14 `288–424 ms` — do **not** treat warm-cache numbers as a speedup claim! Real-world 4G LCP/INP must be measured after production deployment via Lighthouse CI / CrUX.

---

## 3. Caching & Media Optimization Preserved

- `/assets/*`: `public, max-age=31536000, immutable`
- `/images/responsive/*`: `public, max-age=2592000, stale-while-revalidate=604800`
- `/images/*`: `public, max-age=604800, stale-while-revalidate=2592000`
- Private/auth/portal/webhook APIs & HTML (`/admin*`, `/q/*`): `no-store` + `X-Robots-Tag: noindex, nofollow`
- `92` responsive `640w`/`1024w` JPEG variants active (WebP/AVIF still pending tooling `cwebp`/`sharp`/`avifenc`).
