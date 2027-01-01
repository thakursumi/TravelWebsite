# Phase 04 — 07 Functional Regression Report

| Check | Result | Details |
| --- | --- | --- |
| `npm run lint` | **PASS** | `0` errors, `0` warnings |
| `npm run test` (`vitest run`) | **PASS** | `2` files, `11/11` tests |
| `npm run check:assets` | **PASS** | `26/26` referenced images + `38` total local files (incl. 5 editorial JPEGs) |
| `npm run build` | **PASS** | `2.18s` (sitemap + `tsc -b` + `vite build`) |
| Hero Pause/Play + Dots + Slide 3/1 | **PASS** | `aria-pressed="true"`, switches cleanly |
| Destinations Mega Menu (click after hover) | **PASS** | Fixed hover+click race bug caught by Playwright |
| Journeys Mega Menu | **PASS** | Displays 8 styles + 4 featured packages + bespoke CTA |
| Mobile Accordion (`390px`) | **PASS** | Expands cleanly at `14px` Manrope |
| Seasonal Tabs (`Spring`) | **PASS** | Updates cards & link to `/packages?month=April` |
| Journey Finder (`Bali`) | **PASS** | Transfers canonical `/packages?destination=bali` |
| Footer (4 link cols, `/privacy`, `0` generic socials) | **PASS** | Verified in DOM |
| Unique Homepage Photos | **PASS** | `23 / 23` unique, `0` duplicates, `0` broken |
| Console / Page Errors | **PASS** | `0` console errors, `0` page errors |
