# 01 — System Architecture Audit

**Project:** Aurelia Journeys (`aurelia-journeys@1.0.0`)  
**Repository:** `/Users/sumitthakur/Documents/TravelWebsite` (single commit `b687de1f`)  
**Live Deployment:** `https://travel-website-roan-seven.vercel.app/`  
**Audit Date:** 2027-01-01 (Phase 01 of 16)

---

## 1. Detected Technology Stack (Verified from Repository)

| Layer | Technology | Version / Evidence |
| --- | --- | --- |
| Frontend framework | React | `^18.3.1` ([package.json](file:///Users/sumitthakur/Documents/TravelWebsite/package.json)) |
| Build tool & bundler | Vite | `^5.4.21`, `@vitejs/plugin-react@^4.3.4`, `target: 'es2020'` ([vite.config.ts](file:///Users/sumitthakur/Documents/TravelWebsite/vite.config.ts)) |
| Language | TypeScript (strict) | `^5.7.2`, `strict: true` ([tsconfig.app.json](file:///Users/sumitthakur/Documents/TravelWebsite/tsconfig.app.json)) |
| Routing | React Router DOM (SPA) | `^6.28.1` (`BrowserRouter`, 13 routes including `*` catch-all in [src/App.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/App.tsx)) |
| Styling | Tailwind CSS + monolithic custom CSS | `tailwindcss@^3.4.17` + 80.5 KB [src/styles.css](file:///Users/sumitthakur/Documents/TravelWebsite/src/styles.css) (85.96 KB built CSS) |
| Typography | Google Fonts | `Cormorant Garamond` (400/500/600, normal/italic) + `Manrope` (400/500/600/700) in [index.html](file:///Users/sumitthakur/Documents/TravelWebsite/index.html) |
| Animation | Framer Motion | `^11.18.2` (`MotionConfig reducedMotion="user"`) |
| Icons | Lucide React | `^0.468.0` |
| Forms & validation | React Hook Form + Zod | `react-hook-form@^7.54.2`, `@hookform/resolvers@^3.9.1`, `zod@^3.24.1` |
| Backend runtime | Express (Node.js) | `express@^4.21.2`, run via `tsx@^4.19.2` ([server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts)) |
| Security middleware | Helmet + express-rate-limit | `helmet@^8.0.0` (CSP disabled), `express-rate-limit@^7.5.0` |
| Database | SQLite via `better-sqlite3` | `better-sqlite3@^11.7.0`, WAL mode ([server/src/database/db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts)) |
| Testing | Vitest + Playwright | `vitest@^2.1.8` (5 unit tests), `playwright@^1.64.1` ([scripts/browser-smoke.mjs](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/browser-smoke.mjs)) |
| Linting | ESLint 9 + typescript-eslint | `eslint@^9.17.0`, `typescript-eslint@^8.19.1` ([eslint.config.js](file:///Users/sumitthakur/Documents/TravelWebsite/eslint.config.js)) |
| Deployment config | **Missing** | No `vercel.json`, no `api/` serverless functions, no Dockerfile, no CI (`.github/`), no `.env.example`, no `.gitignore` |

---

## 2. Current Architecture Diagram

```mermaid
flowchart LR
  subgraph Client["Browser SPA (React 18 + Vite)"]
    Router["BrowserRouter (src/App.tsx)"]
    Home["Home.tsx (lazy chunk: 15.6 kB)"]
    Pages["Pages.tsx (monolithic chunk: 147.2 kB)"]
    Shared["Shared.tsx + travel.ts (in main chunk: 334.7 kB)"]
    LS["localStorage (wishlist, trip-draft, newsletter)"]
  end

  subgraph Hosting["Vercel Static Deployment (live)"]
    Static["dist/ (HTML, JS, CSS, 23 MB images)"]
    NoSPA["No vercel.json rewrite -> deep links 404"]
    NoAPI["No serverless /api/* -> form submits fail"]
  end

  subgraph LocalAPI["Local Express Server (server/src/index.ts)"]
    Express["Express :3001 (CORS allowlist, Helmet w/o CSP, rateLimit)"]
    Zod["Zod schemas (server/src/validation/enquiry.ts)"]
    SQLite["SQLite WAL (server/data/aurelia.sqlite - 0 rows, committed to git)"]
  end

  Router --> Home
  Router --> Pages
  Home --> Shared
  Pages --> Shared
  Shared --> LS
  Pages -->|"fetch POST /api/*"| Express
  Express --> Zod --> SQLite
  Static -.-> Client
```

---

## 3. Repository Directory Structure & Observations

- `src/App.tsx` — Root router, `MotionConfig`, `WishlistProvider`, `Header`, `Footer`, lazy-loaded `Home` and **all 11 other pages bundled through a single `Pages` dynamic import**.
- `src/pages/Home.tsx` (55 lines) — 13-section editorial homepage (`Hero`, `Intro`, `ExploreWorld`, `FeaturedJourneys`, `TravelYourWay`, `CinematicFeature`, `Bespoke`, `Difference`, `WinterCollection`, `JapanSpotlight`, `TravelDiary`, `JournalSection`, `EnquiryCallout`).
- `src/pages/Pages.tsx` (78 lines, ultra-minified single-line JSX components) — Contains `DestinationsPage`, `DestinationDetailPage`, `PackagesPage`, `PackageDetailPage`, `PlannerPage`, `ExperiencesPage`, `AboutPage`, `JournalPage`, `ArticlePage`, `ContactPage`, `PrivacyPage`, `NotFoundPage`. Poor maintainability and code-splitting granularity.
- `src/components/Shared.tsx` (113 lines) — Contains `useSEO`, `Reveal`, `Image`, `Brand`, `WishlistProvider`/`WishDrawer`, `SearchDialog`, `Header`, `Footer`, `PageTransition`, `Eyebrow`, `SectionTitle`, `ButtonLink`, `PackageCard`, `DestinationCard`, `JournalCard`, `ScrollCue`, `EmptyState`.
- `src/components/EnquiryForm.tsx` (42 lines) — Reusable enquiry form using `react-hook-form` + `zodResolver`.
- `src/data/travel.ts` (93 lines) — **Single hardcoded static catalogue** (`17` destinations, `8` travel styles, `18` packages, `6` journal articles). No CMS or database backing.
- `src/lib/api.ts` (25 lines) — Thin `fetch` wrapper reading `import.meta.env.VITE_API_BASE || ''`.
- `src/styles.css` (80.5 KB, ultra-minified single-line rules) — Mixes `@tailwind` directives with 80 KB of handwritten CSS. No modular component CSS or design-token enforcement.
- `src/types/index.ts` (24 lines) — Clean core TypeScript interfaces (`Destination`, `TravelPackage`, `JournalArticle`, `TravelStyle`, `DayPlan`).
- `server/src/` — Minimal 4-file Express + `better-sqlite3` enquiry capture API (`index.ts`, `database/db.ts`, `database/enquiries.ts`, `validation/enquiry.ts`). **Zero auth, zero admin, zero catalog API, zero newsletter/booking/payment.**
- `scripts/` — `generate-sitemap.ts`, `check-assets.ts`, `browser-smoke.mjs`.
- `public/` — SVG brand marks (`icons/`), `images/` (33 files, including 4 unused hero PNGs totaling ~10.8 MB), stale `robots.txt` and `sitemap.xml` pointing to `http://localhost:5173`.
- **No `.gitignore` exists**: `git ls-files` tracks **15,822 files** total, including **15,702 files in `node_modules/`**, **46 files in `dist/`**, and **3 SQLite database files** (`server/data/aurelia.sqlite`, `-shm`, `-wal`).

---

## 4. Architectural Inconsistencies & Technical Debt

1. **Deployment/Runtime Split Mismatch (P0):** `README.md` documents single-origin `NODE_ENV=production npm start` serving `dist` + `/api/*` via Express + SQLite. Vercel deploys only static `dist/` without `vercel.json` SPA rewrites or serverless/external backend API. SQLite on local disk is incompatible with ephemeral serverless filesystems.
2. **Hardcoded Data Everywhere (P1):** Destinations, packages, itineraries, FAQs, pricing, and journal articles live exclusively in `src/data/travel.ts`, imported synchronously into the main bundle via `Shared.tsx`.
3. **Local-Storage-Only Business Functionality (P1):** Newsletter subscription (`aurelia-newsletter-request`), wishlist (`aurelia-wishlist`), and trip planner drafts (`aurelia-trip-draft`) are browser-only.
4. **Dead / Unused Assets & Code:**
   - `ScrollCue` exported from [Shared.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx#L111) is unused (Home defines its own inline `.hero-scroll` anchor).
   - `public/images/hero/*.png` (~10.8 MB) and `public/images/destinations/santorini.jpg` (824 KB) are unreferenced in source code yet copied into `dist/`.
   - `server/src/index.ts` lines 32 & 43 (`if (parsed.data.website)`) are unreachable dead code because Zod `website: z.string().max(0)` rejects non-empty honeypot strings inside `safeParse()` first.
   - `package.json` places `@vitejs/plugin-react` and `concurrently` in runtime `dependencies` instead of `devDependencies`.
   - `tsconfig.app.json` disables `noUnusedLocals` and `noUnusedParameters`.
5. **Code Readability / Maintainability:** Minified single-line JSX/CSS style in `Pages.tsx`, `Shared.tsx`, `Home.tsx`, `EnquiryForm.tsx`, and `styles.css` slows reviews, diffs, and safe refactors.
6. **Duplicated Logic:** `DestinationCard` / `Home` / `PackageDetailPage` / `PlannerPage` each construct URL params inconsistently (`d.name` vs `d.id` vs `style`). Form schemas (`enquiryFormSchema` in `EnquiryForm.tsx` vs `enquiryObjectSchema` in `server/src/validation/enquiry.ts` vs manual checks in `PlannerPage`) are duplicated and drifted out of sync.
7. **Missing Environment & Ops Scaffolding:** No `.env.example`, no `.gitignore`, no `vercel.json`, no CI workflow, no logging/monitoring, no error boundary (`React.Component` error boundary is missing in `App.tsx` — any runtime render exception whitescreens the app).
8. **Repository Hygiene Side Effect:** Running `npm run test` mutated tracked file `node_modules/.vite/vitest/results.json`.

---

## 5. Build, Lint & Automated Test Baseline

| Command | Result | Notes |
| --- | --- | --- |
| `npm run typecheck` | PASS (0 errors) | `tsc -b --pretty false` |
| `npm run lint` | PASS (0 errors, 0 warnings) | `eslint .` (`no-explicit-any: off`) |
| `npm run test` | PASS (1 file, 5 tests, 477 ms) | Data integrity tests in [src/data/travel.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/data/travel.test.ts); zero component, API, or validation tests |
| `npm run check:assets` | PASS | Confirms 25 referenced image paths exist out of 33 local files; does not detect unused files, duplicates, wrong mappings, or portrait/landscape mismatches |
| `npx vite build --outDir /tmp/aurelia-dist` | PASS (4.50 s) | 1,960 modules transformed; JS+CSS = 583.76 kB raw / 163.61 kB gzip (`dist/images` = 23 MB extra) |
| `npm run test:e2e` | Not run directly against live DB | Replicated & expanded via isolated Playwright suite against temp SQLite DB (`audit/results/*.json`) |

---

## 6. Target Production Architecture Recommendation

For Phase 02+, evolve cleanly without discarding the editorial frontend:
- **Database:** Migrate from local SQLite file to managed Postgres (e.g., Supabase or Neon + Drizzle/Prisma) with proper migrations, indexes, backups, and row-level security. Keep the repository adapter pattern already started in `server/src/database/`.
- **Backend API:** Deploy versioned REST/RPC API (Node/Express/Fastify on persistent host or Next.js/Vercel serverless + Postgres) with JWT/HttpOnly-session admin auth, RBAC, email notifications (Resend/Postmark), audit logging, and strict schema validation.
- **Frontend:** Split `Pages.tsx` into individual route modules + feature folders, centralize API/data fetching (TanStack Query), keep Vite SPA (with `vercel.json` rewrites + pre-rendering/SSR meta edge middleware for SEO) **or** evaluate migrating public routes to SSR/SSG only if organic SEO requires full server-rendered HTML without prerendering.
