# 01 — Performance Baseline

**Phase:** 14 of 16 — Responsiveness, Performance, Accessibility & Production Optimization  
**Raw Data:** [baseline.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-14/results/baseline.json)  
**Testing Condition:** Local Express production build (`dist/`), Chromium headless (`1440×900`), unthrottled loopback — **laboratory measurements only (NOT real-user CrUX field data)**. Lighthouse CLI is not installed locally (`lighthouse not found`).

## 1. Public Route Baseline

| Route | TTFB (ms) | FCP (ms) | LCP (ms) | CLS | Requests | JS Bytes | CSS Bytes | Img Bytes |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` | `3` | `324` | `444` | `0.0007` | `22` | `399,418` | `173,682` | `1,906,391` |
| `/destinations` | `3` | `60` | `120` | `0` | `33` | `381,480` | `173,382` | `2,537,108` |
| `/destinations/bali` | `1` | `48` | `84` | `0` | `26` | `565,551` | `173,382` | `551,546` |
| `/packages` | `2` | `56` | `56` | `0` | `32` | `410,100` | `173,382` | `2,220,011` |
| `/packages/bali-romantic-escape` | `1` | `48` | `48` | `0` | `22` | `597,906` | `173,382` | `1,306` |
| `/plan-your-trip` | `2` | `40` | `244` | `0` | `32` | `399,243` | `173,382` | `2,220,011` |
| `/journal` | `1` | `60` | `60` | `0` | `25` | `526,565` | `173,382` | `598,908` |
| `/contact` | `1` | `48` | `80` | `0` | `16` | `475,663` | `173,382` | `101,161` |

## 2. API Baseline (Median of 5 Requests)

| Endpoint | Median (ms) | Max (ms) | `Cache-Control` Header |
| --- | :---: | :---: | --- |
| `/api/health` | `1.07` | `3.01` | `none` |
| `/api/destinations` | `2.05` | `3.52` | `none` |
| `/api/packages` | `1.42` | `2.21` | `none` |
| `/api/categories` | `0.70` | `1.02` | `none` |
| `/api/journal` | `0.57` | `0.98` | `none` |
| `/api/settings/public` | `0.51` | `0.66` | `none` |

## 3. Baseline Gaps Identified

1. `hasSkipLink: false` across all `8` routes (WCAG 2.2 AA navigation gap).
2. Zero `Cache-Control` headers on public read-only APIs and zero explicit `no-store` on private `/api/auth`, `/api/admin`, `/api/portal`.
3. `vercel.json` CSP missing Phase 12 `checkout.razorpay.com` & `api.razorpay.com` origins.
4. No `manualChunks` vendor split in `vite.config.ts` (invalidating `370 kB` monolith `index-*.js` on every deploy).
5. `PageTransition` initialized `<main>` at `opacity: 0` on first mount.
