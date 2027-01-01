# Phase 02 — 08 Build & Test Results

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Type checking | `tsc -b` (via `npm run build` / `typecheck`) | **PASS (0 errors)** | Clean across `src/`, `server/src/`, `scripts/` |
| Linting | `npm run lint` | **PASS (0 errors, 0 warnings)** | Fixed `react-hooks/exhaustive-deps` inline comment error |
| Unit tests | `npm run test` (`vitest run`) | **PASS (2 files, 11/11 tests)** | `travel.test.ts` (5) + new `filters.test.ts` (6), 590 ms |
| Asset integrity | `npm run check:assets` | **PASS** | `26` referenced image paths exist (up from 25; `santorini.jpg` now used!) / `33` local files |
| Production build | `npm run build` | **PASS (2.10 s)** | `generate-sitemap.ts` (51 URLs, prod origin) + `tsc -b` + `vite build` |
| Bundle sizes | `dist/assets/` | Verified | `index-ClJ7l8QN.js` `341.00 kB` (`111.32 kB` gz), `Pages-DLMkOvPD.js` `155.09 kB` (`43.87 kB` gz), `Home-RNFGlQDW.js` `15.54 kB` (`4.99 kB` gz), `index-CnEezEbj.css` `95.53 kB` (`19.78 kB` gz) |
| Vercel rewrite regex | Automated check | **PASS** | 13/13 SPA routes match; 9/9 API/static paths excluded |
| Express API hardening | Isolated Node test (`:3097`) | **PASS (8/8 tests)** | Health DB ping, CSP, Permissions-Policy, `400`, `413`, past-date `400`, dash-phone `400`, silent honeypot, CSPRNG ref w/o DB `id`, 18-dest `201` |
| Playwright E2E regression | Headless Chromium (`:3097`) | **PASS** | All functional assertions + **55/55** viewport checks (`0` overflows, `0` hero overlaps, `0` CTA clips, `0` console errors, `0` page errors) |
| Post-fix visual checks | `home-1440-hero-slide1`, `768`, `375`, `320` | **PASS** | `eyebrowColor: rgb(240, 214, 181)`, `metaAboveFinder: true`, `finderInsideHero: true` |

*(Not executed: live Vercel preview deploy — `vercel` CLI absent; live Lighthouse re-run — requires deployed preview URL.)*
