# 15 — Existing Working Features Baseline

**Purpose:** Document every verified working feature that **MUST be preserved** (never broken or unnecessarily rebuilt) throughout Phases 02–16.

| Feature | Route / Location | Verification Evidence | Preserve Notes |
| --- | --- | --- | --- |
| Brand visual identity (`#10272B`, `#F4EFE6`, `#C79D68`, Cormorant Garamond + Manrope) | Global (`styles.css`, `public/icons/*.svg`) | Screenshots inspected (`home-1440-hero-slide1..4.png`, `home-1440-full.png`) | Enhance contrast & font sizes without turning into a generic template |
| 4-slide Hero carousel (Next/Prev buttons, slide index `01 / 04`) | `/` ([Home.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Home.tsx)) | Playwright cycled slides 1 -> 4 & screenshots verified | Preserve; fix subtitle selector, top scrim, mobile collision, mount delay |
| Scrolled sticky header transition (transparent -> frosted ivory) | Global ([Shared.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx)) | Confirmed in `home-1440-hero-slide1.png` vs `packages-from-home-bali.png` | Preserve |
| Mobile full-screen navigation drawer w/ body scroll lock & focus trap | Global (`≤820px`) | Verified in `browser-smoke.mjs` & code review (`keepFocusInside`) | Preserve |
| Global search overlay (`ESC` close, focus trap, covers destinations/packages/styles/journal) | Global (`SearchDialog`) | Verified in Playwright: `"Bali"` returns 3 typed results (`Destination`, `Journey`, `Journal`) | Enhance with keyboard arrows & fuzzy matching |
| Wishlist / Saved journeys drawer (`localStorage` persistence, add/remove, header count badge) | Global (`WishlistProvider`) | Verified in Playwright: count increments `0 -> 1`, badge visible in header | Preserve local UX; add optional account sync later |
| Homepage editorial sections (13 cohesive bands) | `/` | Verified in `home-1440-full.png` | Preserve structure; fix image repeats & copy/counts |
| All 17 destination cards & detail routes | `/destinations`, `/destinations/:slug` | Verified count `17`, Bali detail rendered cleanly | Preserve; add URL filter sync & Santorini destination |
| All 18 packages & filtering/sorting/reset logic | `/packages`, `/packages/:slug` | Verified reset returns `18`; `?destination=italy` filters correctly (data bug aside); sorting & mobile filter drawer work | Preserve; fix casing sync, Santorini mapping, pluralization |
| Package detail itinerary accordion (`aria-expanded`) | `/packages/:slug` | Verified Playwright click expands Day 2 (`aria-expanded="true"`) | Preserve |
| Package detail FAQ accordion (`aria-expanded`) | `/packages/:slug` | Verified Playwright click expands FAQ 2 (`aria-expanded="true"`) | Preserve |
| Package detail photo lightbox (`Escape` close, Next/Prev) | `/packages/:slug` | Verified open/cycle/Escape close in Playwright | Enhance with unique photos, arrow keys, focus trap |
| 8-step Trip Planner wizard w/ local draft persistence across reload | `/plan-your-trip` | Verified Playwright: draft restored `17` selections after reload | Preserve; fix `?destination=` prefill, past dates, phone regex, Review edits, 17-dest API limit |
| Experiences collection filter view | `/experiences?style=` | Code-verified; renders 8 style collections + filtered packages | Preserve |
| Journal listing & article reader w/ sticky TOC sidebar & tips | `/journal`, `/journal/:slug` | Code-verified & SEO snapshot verified | Preserve |
| Reusable EnquiryForm w/ React Hook Form + Zod validation + confirmation reference | `/contact`, `/packages/:slug` | Verified inline validation + local Express `201` save | Preserve; add date validation, unique field IDs, live backend |
| Local Express + SQLite API (`GET /api/health`, `POST /api/enquiries`, `POST /api/itinerary-requests`, Helmet, CORS allowlist, rate limit, parameterized SQL) | `server/src/` | Verified via isolated API audit script (`201`, `403` CORS, `429` rate limit, `404` no public read) | Harden & migrate persistence for cloud production |
| Unit tests & static checks (`typecheck`, `lint`, `vitest`, `check:assets`) | `package.json` | All 4 exited `0` (5/5 unit tests passed) | Preserve & expand with API + E2E + a11y tests |
| Reduced motion support (`MotionConfig reducedMotion="user"` + CSS `@media (prefers-reduced-motion: reduce)`) | `App.tsx`, `styles.css` | Verified in code | Preserve |
| Zero horizontal overflow across all 11 viewports (`320px`–`2560px`) | 5 tested routes (55 checks) | Verified in `responsive-matrix.json` (`0 / 55` overflows) | Preserve while fixing 320px hero collision & font floor |
| Custom 404 SPA route (`*`) | `NotFoundPage` | Verified Playwright: `"This page took the scenic way."` | Preserve; ensure hosting returns proper HTTP 404/200 behavior |
