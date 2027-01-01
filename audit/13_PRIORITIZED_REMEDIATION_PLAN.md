# 13 — Prioritized Remediation Plan

**Execution Rule:** Do **not** rebuild Aurelia Journeys from scratch. Preserve the refined luxury editorial palette (`#10272B`, `#F4EFE6`, `#C79D68`, Cormorant Garamond + Manrope) and every baseline working feature in [15_EXISTING_WORKING_FEATURES_BASELINE.md](file:///Users/sumitthakur/Documents/TravelWebsite/audit/15_EXISTING_WORKING_FEATURES_BASELINE.md).

---

## Priority Tier 0 — Critical Blockers (Do First: Phase 02)

1. **Fix Vercel SPA routing & deployment split (`ISS-001`, `ISS-002`, `ISS-003`):**
   - Add `vercel.json` with SPA rewrite (`/{routes}` -> `/index.html`, excluding `/api/*` and static assets) AND security/cache headers.
   - Change Footer `<a href="/privacy">` to React Router `<Link to="/privacy">`.
   - Select & document production API hosting strategy (managed Postgres + serverless API or separate persistent API host with `VITE_API_BASE` + `CORS_ORIGIN`).
2. **Fix repository hygiene & prevent PII commits (`ISS-004`):**
   - Create `.gitignore` (`node_modules/`, `dist/`, `.env*`, `server/data/*.sqlite*`, `coverage/`, `.vercel/`).
   - Untrack `node_modules/`, `dist/`, and `server/data/aurelia.sqlite*` via `git rm --cached`.
   - Add `.env.example` documenting `PORT`, `DB_PATH`/`DATABASE_URL`, `CORS_ORIGIN`, `SITE_URL`, `VITE_API_BASE`, `TRUST_PROXY`.
3. **Fix Hero subtitle invisibility bug (`ISS-005`):**
   - Change `.hero-content > div > p` to `.hero-content > p` in [src/styles.css](file:///Users/sumitthakur/Documents/TravelWebsite/src/styles.css#L15) (and add top dark scrim over hero for Slide 3 Swiss Alps nav readability).
   - Remove long mount opacity delays on hero `h1`, subtitle, and CTAs so above-the-fold renders crisp at paint.

## Priority Tier 1 — Major Functional, Data, Security & A11y Fixes (Phases 03–06)

1. **Fix Broken User Workflows (`ISS-006`–`ISS-012`):**
   - Standardize destination query params on canonical `d.id`/`d.slug` (fixing `Bali` vs `bali` dropdown desync).
   - Preserve destination context on `DestinationDetailPage` style links (`/packages?destination=${d.slug}&style=${x}`).
   - Hydrate `PlannerPage` initial `destinations` from `?destination=` query param.
   - Enforce current-month-or-future date validation (`min` attribute + Zod refine) on **both** client (`EnquiryForm`, `PlannerPage`) and server (`enquiryObjectSchema`).
   - Raise/remove `max(16)` cap in `itinerarySchema` so selecting all 17+ destinations succeeds.
   - Add strict phone regex validation on `PlannerPage` step 6 matching backend schema.
   - Add `Edit` buttons on `YOUR NOTES` and `CONTACT` rows in `PlannerPage` review step; add clickable mobile step indicator.
   - Sync `DestinationsPage` filters to URL query params (`useSearchParams`).
   - Add React `ErrorBoundary` wrapping `<Routes>`.
2. **Fix Data Integrity (`ISS-013`–`ISS-015`):**
   - Add real `greece`/`santorini` destination and remap `santorini-white-and-blue` to use `santorini.jpg`!
   - Replace hardcoded `"16 DESTINATIONS"` with dynamic `${destinations.length}`.
   - Fix duplicate country labels via helper `formatLocation(name, country)`.
3. **Harden API & Upgrade Vulnerable Dependencies (`ISS-016`–`ISS-021`):**
   - Return `400` on malformed JSON, `413` on oversized payload (>32 KB), uniform `fields` error shape, silent honeypot handling, no leaked internal `id`, `crypto.randomBytes()` reference numbers with retry, `TRUST_PROXY`, DB ping in `/api/health`, graceful `SIGTERM` shutdown, and Helmet CSP + `Permissions-Policy`.
   - Upgrade `zod`, `react-router-dom`, `vite`, `vitest`, and dev transitive packages (`npm audit` -> 0 critical/high).
4. **Fix Accessibility, Typography Floor & Contrast (`ISS-022`–`ISS-024`):**
   - Raise micro-typography floor: UI labels/eyebrows `≥11–12px`, body `≥14–16px`, mobile inputs **`≥16px`** (prevents iOS zoom).
   - Darken light gold/taupe tokens on ivory/warm/white backgrounds until all text meets **WCAG AA ≥4.5:1** (`≥3:1` for large display italics).
   - Fix `320px` hero collision (`hero-location` vs `hero-controls`) and bottom CTA clipping by switching hero bottom cluster to clean responsive flex layout + fluid padding.
   - Expand interactive touch targets to `≥44×44px` on mobile.
5. **Fix Core Performance & SEO Blockers (`ISS-025`–`ISS-030`):**
   - Move `public/images/hero/*.png` (`10.8 MB`) outside `public/`.
   - Remove global `<link rel="preload" href="/images/hero/amalfi-coast.jpg">` from `index.html`; preload only on `/`.
   - Add explicit `width`/`height` + `aspect-ratio` on all images & font fallbacks to cut CLS from `0.383 -> ≤0.05`.
   - Add `SITE_URL` config + regenerate `robots.txt` & `sitemap.xml` (no `localhost`!).
   - Generate `og-image.jpg` (`1200×630`), add `og:image`, `twitter:image`, `og:url`, canonical, and JSON-LD (`TravelAgency`, `TouristDestination`, `TouristTrip`, `FAQPage`, `Article`, `BreadcrumbList`).
   - Add static prerendering for public routes so non-JS crawlers & social bots see real metadata.

## Priority Tier 2 — Full Platform Build-Out (Phases 07–15)

- **Postgres Migration & Real Backend Services:** Customers, Enquiries CRM, Catalog CRUD, Newsletter subscribers (double opt-in + unsubscribe), Email notifications (Resend/Postmark), Wishlist account sync.
- **Admin Panel & CMS (`/admin`):** Secure session auth + RBAC + Lead pipeline Kanban + Package/Destination/Itinerary Builder + Journal CMS + Media Uploader (AVIF/WebP pipeline) + Quotes + Bookings + Payments + Audit Logs.
- **Image Replacement & Responsive Media Pipeline:** Unique golden-hour editorial shots per destination/package/journal/diary slot (zero repeats on homepage; 3+ unique photos per lightbox gallery; authentic geographic shots verified), automated `480/800/1200/1600w` AVIF/WebP `<picture>`.
- **Luxury UX Polish:** Editorial mega-menu, scannable inclusion icons on package cards, fuzzy command-palette search (`shadcn/ui` `Command`), route-level code splitting of `Pages.tsx`, self-hosted WOFF2 fonts, real verified business contact/social/privacy copy when supplied.

## Priority Tier 3 — Final Verification & Launch (Phase 16)

- Full automated regression suite (Vitest unit + API integration + Playwright E2E across 11 viewports + Axe a11y + Lighthouse CI budgets).
- Security penetration checklist, backup/restore drill, staging UAT, and production launch checklist.
