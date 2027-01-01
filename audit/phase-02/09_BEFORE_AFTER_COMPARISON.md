# Phase 02 — 09 Before / After Comparison

| Dimension | Phase 01 (Before) | Phase 02 (After) |
| --- | --- | --- |
| Direct sub-route config (`vercel.json`) | Missing -> live 404 on every sub-route | `vercel.json` SPA rewrite + security/cache headers *(awaiting preview deploy)* |
| Footer `"Privacy note"` link | Plain `<a href="/privacy">` (reload -> 404) | React Router `<Link to="/privacy">` (SPA) |
| `favicon.ico` | `404` on Vercel | Valid `426 B` multi-size ICO (`200 OK`) |
| Git SQLite DB tracking | `3` SQLite files tracked; no `.gitignore` | `.gitignore` added; SQLite untracked via `git rm --cached` |
| Hero subtitle contrast (Slides 1–4) | `#72746E` dark grey (`2.87:1`, unreadable) | `#F4EFE6` crisp ivory (`shadow` + gradient scrim) |
| Hero eyebrow & nav on Slide 3 Swiss Alps | Low contrast over snow/palms | `#F0D6B5` champagne + top dark header scrim |
| Hero initial mount visibility | Delayed ~1s fade (`h1`/subtitle/CTA invisible on mobile/tablet shots) | Instant LCP visibility |
| `320px` hero layout | Location collided w/ arrows; CTA clipped | Clean flow stack; `0` overlaps, `0` clips across 11 viewports |
| `768px` hero meta bar | Touched Journey Finder card | Clean vertical spacing (`metaAboveFinder: true`) |
| `1440px` bento grid | Large empty beige hole (col 3 row 1) | Balanced 2-tile row spanning col `2/4` |
| Japan Spotlight / Style arrows / Tile index | Descenders & arrows overlapped text/numbers | Clear spacing & line-height; zero overlaps |
| Homepage destination caption | Hardcoded `"16 DESTINATIONS"` | Dynamic `"18 DESTINATIONS"` |
| `Santorini, White & Blue` | Mapped to `Italy` + Amalfi photo (`santorini.jpg` unused) | Mapped to `Santorini, Greece` + `santorini.jpg` |
| Duplicate country labels | `8` labels (`"Maldives, Maldives"`, `"Japan, Japan"`, etc.) | `0` duplicates via `formatLocation()` |
| Singular/plural counts | `"1 places"`, `"1 thoughtfully planned journeys"` | `"1 place"`, `"1 thoughtfully planned journey"` |
| Destination query casing | `?destination=Bali` left dropdown on `"All destinations"` | Canonical `?destination=bali` + auto-normalization |
| Destination detail style links | Dropped destination context | Preserves `?destination=<id>&style=<style>` |
| Planner `?destination=` & corrupted draft | Ignored query param; fragile JSON parse | Prefills destination; sanitizes corrupted draft |
| Planner past dates & phone | `2020-12` & `abcdefg` accepted | Rejected client & server (`min` + Zod) |
| Planner 17/18 destinations submit | HTTP `400` (`max(16)`) | HTTP `201` (`max(30)`) |
| Planner Review Edit buttons & moods | 6/8 Edit buttons; 6 moods | **8/8 Edit buttons**; **9 moods** (incl. Wellness/Wildlife/Group) |
| API error codes & security | `500` on bad JSON / >32KB, leaked `id` & honeypot, `Math.random()`, no CSP/`trust proxy` | `400`/`413`, silent honeypot, CSPRNG ref, no `id`, CSP + `Permissions-Policy` + `TRUST_PROXY`, DB health ping, graceful shutdown |
| Sitemap / robots origin | `http://localhost:5173` (50 URLs) | `https://travel-website-roan-seven.vercel.app` (51 URLs) |
| Global error recovery | None (runtime error whitescreens app) | Luxury-styled `ErrorBoundary` globally & per route |
| Unit tests | `5` tests (1 file) | **`11` tests (2 files)** |
| Generic social links | `instagram.com/` & `pinterest.com/` (`ig` LH fail) | Cleanly gated behind `verifiedSocialLinks` |
