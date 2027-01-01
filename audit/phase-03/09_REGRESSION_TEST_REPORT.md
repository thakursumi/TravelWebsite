# Phase 03 — 09 Regression Test Report

**Machine-readable results:** [phase-03-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-03/results/phase-03-qa.json)

| Verification Gate | Result | Details |
| --- | --- | --- |
| `npm run lint` | **PASS** | `0` errors, `0` warnings |
| `npm run test` (`vitest run`) | **PASS** | `2` files, `11/11` tests (`travel.test.ts` + `filters.test.ts`) |
| `npm run check:assets` | **PASS** | `26/26` referenced images exist |
| `npm run build` | **PASS (2.05s / 2.38s)** | `tsc -b` + `vite build`; `index` JS grew only `+1.6 kB` gzip for full UI kit & motion presets (`0` new npm dependencies!) |
| Playwright Toast check | **PASS** | Saving package fires `"Saved to your collection"` toast |
| Playwright FilterChip check | **PASS** | `2` chips render on `?destination=bali&style=Honeymoon`; clicking `Bali ×` removes param -> `?style=Honeymoon` |
| Playwright Breadcrumb check | **PASS** | Verified on `/destinations/bali`, `/packages/santorini-white-and-blue`, `/journal/slow-travel-bali` |
| Playwright Package inclusion strip | **PASS** | Rendered on all `4` homepage featured cards |
| Playwright Typography check | **PASS (`0` nodes `<10px`)** | Down from `120` `<11px` nodes (min `6–7px`) in Phase 01 |
| Playwright 11-viewport matrix (`320–2560px` × 5 routes) | **PASS (`55/55`)** | `0` horizontal overflows, `0` console errors, `0` page errors |
| Visual spot-check: `detail-hero-meta` & `home-320` | **PASS** | `rgba(247, 243, 236, 0.92)` confirmed in screenshot |
