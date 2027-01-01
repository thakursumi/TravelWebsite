# 02 — Package Detail Transformation

**Route:** `/packages/:slug` (`18` live routes; unknown slugs render `NotFoundPage`)  
**Component:** `src/pages/PackageDetailPage.tsx` (`37.65 kB` / `12.96 kB` gzip)

## 1. Template Section Architecture

1. **Hero & Asymmetric Gallery Mosaic** — Dominant hero frame (`1.55fr`) + `2` stacked companion thumbnails (`1fr`) on desktop (`>720px`), single full-bleed mobile hero (`≤720px`). Includes `<Breadcrumb light />`, eyebrow (`Domestic|International · Category`), editorial `<h1>`, destination link + duration, `View gallery (0N)`, `Sample PDF`, `Save`, and `Share`.
2. **Essential Facts Bar** — 6-column summary (`Duration`, `Stay standard`, `Meals`, `Transfers`, `Flights`, `Illustrative from ₹X / person`) collapsing gracefully to 3-col (`≤1120px`) and 1-col (`≤720px`).
3. **Sticky Section Navigation** — `Overview`, `Highlights`, `Itinerary`, `Route`, `Stay`, `Inclusions`, `Pricing`, `FAQs` with `IntersectionObserver` active-underline tracking and `scroll-margin-top: 132px`.
4. **Overview** — Editorial lead copy, travel style chips linking to `/packages?destination=<id>&style=<Style>`, and link to `/destinations/:slug`.
5. **Signature Highlights** — 3 photography-backed numbered highlight cards labeled honestly as sample itinerary highlights.
6. **Interactive Day-Wise Timeline** — Vertical editorial timeline with `Expand all`, `Collapse all`, `PDF` button, and per-day location/meal/transfer badges.
7. **Ordered Route Overview** — Factual numbered stop cards (`Arrival` / `Stay` / `Excursion` / `Departure`) with destination coordinates.
8. **Accommodation Standard** — Honest sample stay category card noting `durationNights` nights, `mealsIncluded`, `bestTime`, and explicit confirmation caveat.
9. **Inclusions, Exclusions & Notes** — Clear 2-column checklists + `Visa & Entry Notes` + `Local Planning Tip`.
10. **Pricing Transparency Panel** — Deep-teal panel displaying indicative INR starting price, twin-sharing sample basis, 4 quotation factors, `Customize in trip planner`, and `Download sample PDF`.
11. **Package-Specific FAQs** — Tailored per-package Q&A prepended to core sample-pricing FAQs inside accessible `<button aria-expanded>` accordions.
12. **Related Journeys** — 3 deterministic matches via `getSimilarPackages([pkg], packages, 3)` rendered with Phase 06 `PackageMarketplaceCard` (`variant="related"`).
13. **Desktop Sticky Enquiry Sidebar (`#enquire`)** — Price, `Customize journey`, `Sample PDF`, and full validated `EnquiryForm` passing `type="package"`, `destination`, `packageId`, and `packageTitle`.
14. **Mobile Sticky Action Bar (`≤980px`)** — Compact bottom bar (`FROM ₹X`, Save icon, PDF icon, gold `Enquire` anchor) with `padding-bottom: 68px` on `.pd-page` and toast clearance (`bottom: 76px`).
15. **Fullscreen Gallery Lightbox** — Keyboard arrows, Escape close, focus trap, focus restoration, body scroll lock, image counter & captions.

## 2. Visual QA Polish Applied

After inspecting Phase 07 screenshots:
- Tightened `.pd-gallery-mosaic.has-thumbs .pd-hero-overlay { max-width: 60%; padding-right: 32px; }` and `h1` clamp (`clamp(38px, 4.6vw, 66px)`) so long titles (*New Zealand, Southern Light*) stay cleanly inside the primary image frame without crossing the gallery seam.
- Added `top: 72px; z-index: 25; box-shadow: 0 -4px 0 var(--color-bg);` on `.pd-anchor-nav` to eliminate a 1px hairline peeking scrolled timeline dot behind the sticky bar.
- Changed `.pd-route-list` to `repeat(2, minmax(0, 1fr))` on desktop (`1fr` on `≤720px`) to avoid orphaned `3 + 1` layouts on 4-stop routes (e.g., *Romantic Bali Escape*).
- Adjusted mobile `@media (max-width: 720px) { .pd-hero-wrap { padding-top: 63px; } }` to close the thin header-to-hero seam on `390px`.
