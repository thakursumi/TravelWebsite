# 12 — Functional Regression Report

**Phase:** 08 of 16  
**Final Verification:** 2027-01-01 (`task-705` Playwright E2E + post-polish rebuild)

## 1. Test & Build Summary

| Check | Result |
| --- | --- |
| `npm run lint` | **PASS** (`0` errors, `0` warnings) |
| `npm run test` (Vitest `2.1.9`) | **PASS** (`5` files, **`24/24`** tests: `filters` 6, `travel` 6, `packages` 6, `itineraryPdf` 2, `planner` 4) |
| `npm run check:assets` (`task-701`) | **PASS** (`26/26` paths in `travel.ts`; `38` local files) |
| `npm run build` | **PASS** (`0` TS errors, `51` sitemap URLs) |
| Playwright Phase 08 E2E ([phase-08-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-08/results/phase-08-qa.json)) | **PASS** (corrupt draft recovery, `?package=` prefill, multi-select, past-date rejection, `noPiiInLocalDraft: true`, `draftVersion: 2`, required consent block, isolated SQLite persistence for BOTH Planner + Quick Contact, draft wipe on success, `22/22` viewport checks, `0` overflows, `0` console/page errors) |

## 2. Production Bundle Note (Code-Splitting Improvement)

Modularizing `PlannerPage` (`26.78 kB` / `8.60 kB` gz) and `ContactPage` (`5.87 kB` / `2.35 kB` gz) allowed Vite to split `Pages.tsx` down from `155.22 kB` → **`55.54 kB`** (`15.90 kB` gz) and isolate `EnquiryForm` (`97.36 kB`, incl. `zod` + `react-hook-form`) into a shared lazy chunk loaded only by form routes.

## 3. Files Created & Modified in Phase 08

**Created:** `src/lib/planner.ts`, `src/lib/planner.test.ts`, `src/pages/PlannerPage.tsx`, `src/pages/ContactPage.tsx`, `src/styles/phase08.css`, `audit/phase-08/01_…12_.md`, `audit/phase-08/results/phase-08-qa.json`, `audit/phase-08/screenshots/` (`6` PNGs).

**Modified:** `src/components/EnquiryForm.tsx` (`mode?: 'full' | 'quick'`), `src/styles.css` (`@import './styles/phase08.css';`), `src/App.tsx` (lazy imports switched to `./pages/PlannerPage` and `./pages/ContactPage`).

## 4. Visual QA Polish Applied

- Increased `.pl-hero-inner > p` `max-width` from `560px` → `720px` so the subtitle sits on a single line at `1440px` without an orphaned word.
- Added `min-width: 0` on `.pl-dest-search input` so mobile `390px` placeholder text fits comfortably inside its right padding.

## 5. Remaining Limitations

- **Live deployment & cloud DB:** `vercel` CLI absent locally; cloud Postgres/Supabase, email/CRM dispatch, and admin CRM dashboard remain scheduled for Phases 09–11.
- **Dead exports:** `src/pages/Pages.tsx` still retains legacy unused exports (`DestinationsPage`, `DestinationDetailPage`, `PackagesPage`, `PackageDetailPage`, `PlannerPage`, `ContactPage`); active routes (`ExperiencesPage`, `AboutPage`, `JournalPage`, `ArticlePage`, `PrivacyPage`, `NotFoundPage`) remain intact.
- **Media & security backlog:** `4` unused hero PNG originals (`~10.83 MB`), gallery reuse, and `20` npm audit advisories remain open; physical iOS/Android device testing was not run.
