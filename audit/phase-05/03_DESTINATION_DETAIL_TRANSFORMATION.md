# 03 — Destination Detail Transformation

**Route:** `/destinations/:slug` (18 live routes; unknown slugs render `NotFoundPage`)  
**Component:** `src/pages/DestinationDetailPage.tsx` (`36.08 kB` / `12.36 kB` gzip)  
**Supporting Data:** `src/data/destinationExtras.ts` (`DestinationPracticalInfo`)

## 1. Template Section Architecture

Every destination renders a 12-section editorial layout populated strictly from verified source fields (sections hide gracefully if backing data is absent):

| # | Section | Key Elements & Behaviour |
| --- | --- | --- |
| 1 | Cinematic Hero | Full-bleed destination hero image, protective shade, `<Breadcrumb light />` (`Home › Destinations › {Name}`), region/country eyebrow, serif `<h1>`, tagline, 4 actions (`Plan a trip`, `Explore N journey(s)`, `Save`, `Share`), coordinates, `BEST TIME`. |
| 2 | Overview & Facts Grid | Destination intro prose + 4 icon-paired fact cards (`Best time to visit`, `Suggested stay`, `Local currency`, `Languages`). |
| 3 | 12-Month Seasonal Timeline | `JAN`–`DEC` interactive buttons computed via `isRecommendedMonth()`. Recommended months render dark teal (`is-best`, `Best`); shoulder months render ivory (`Check`). Each links to `/packages?destination=<id>&month=<Month>` with descriptive `aria-label` and non-binding seasonal disclaimer. |
| 4 | Signature Experiences | Numbered editorial list (`01`–`04`) of destination-specific experiences linking to `safeDestinationHref(d.id)`. |
| 5 | Interactive Gallery & Lightbox | Asymmetric 3-tile grid (`1.35fr 1fr 1fr`, `4/3` aspect ratio) with `01 / 03` badges. Clicking opens fullscreen modal lightbox (`role="dialog"`, `aria-modal="true"`) with `ArrowLeft`/`ArrowRight`, `Escape`, focus trap, focus restoration, and body scroll lock. |
| 6 | Local Wisdom & Style Context | Local planning tip (`d.tip`) + travel style tags linking via `safeStyleHref(style, d.id)` so destination context is preserved (`/packages?destination=<id>&style=<Style>`). |
| 7 | Related Journeys (`#journeys`) | Exact match `packages.filter(p => p.destinationId === d.id)` rendered as `<PackageCard />` plus `All {Name} journeys` link. Includes honest `.dest-empty-packages` fallback with planner CTA if a destination has zero packages. |
| 8 | Practical Planning Notes | 4 structured cards (`Transport`, `Etiquette`, `Visa guidance`, `Accessibility`) + `reviewedAt` timestamp (`2027-01-01`) and instruction to confirm entry rules with official government portals. |
| 9 | Destination FAQs | Accessible `<button aria-expanded>` accordion (`AnimatePresence`) with destination-specific questions and answers. |
| 10 | Related Destinations | Up to 3 cards matching same `region` or overlapping `styles`, with `showMeta` and `All 18 destinations` link. |
| 11 | Bottom Planning CTA | Deep teal editorial callout linking to `/plan-your-trip?destination=<id>`. |
| 12 | Structured Data & Meta | `useSEO()` dynamically injects `og:image`, `twitter:image`, `TouristDestination`, `BreadcrumbList`, and `FAQPage` JSON-LD scripts (cleaned up on unmount). |

## 2. Visual Contrast Polish (Caught & Fixed During Visual QA)

During visual inspection of `audit/phase-05/screenshots/destination-santorini-1440.png`:

- **Defect found:** Inherited `.button-glass` (`background: rgba(255,255,255,.12)` in `src/styles.css`) placed white text (`SAVE`) across Santorini's bright sunlit whitewashed parapet wall, lowering contrast.
- **Fix applied:** Added higher-specificity `section.destination-detail-hero .button-glass` rules in `src/styles/phase05.css`:
  - `background: rgba(16, 39, 43, 0.46)`
  - `border-color: rgba(247, 243, 236, 0.72)`
  - `color: #f7f3ec`
  - `backdrop-filter: blur(8px)`
  - Hover darkens to `rgba(16, 39, 43, 0.68)`.
  - Saved state uses `#f0d6b5` text and border.
- **Verification:** Confirmed live computed styles (`rgba(16, 39, 43, 0.46)`, `rgb(247, 243, 236)`) and visually re-inspected `destination-santorini-1440.png` and `destination-italy-1440.png`.

## 3. Sharing & Wishlist Behaviour

- **Wishlist (`Save` / `Saved`):** Syncs instantly with `localStorage` key `aurelia-wishlist` (`destination:<slug>`), updates header count and drawer, prevents duplicates, emits Phase 03 toast notifications. Clearly client-local until account auth is implemented.
- **Share (`handleShare`):** Uses native `navigator.share({ title, text, url })` when available (ignoring user `AbortError`), falling back to `navigator.clipboard.writeText(shareUrl)` with success toast (`Link copied for {Name}`) or manual copy hint if clipboard access is denied.

## 4. Destination-by-Destination Verification (18 / 18 Verified)

All 18 slugs were loaded directly via Playwright (`http://127.0.0.1:3089/destinations/:slug`) in `audit/phase-05/results/phase-05-qa.json`:

| Slug | H1 | Best Months | Gallery | Practical | FAQs | Related Dests | JSON-LD | Broken Imgs | Plan Href |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `bali` | Bali. | 7/12 | 3 | 4 | 2 | 3 | 3 | 0 | `/plan-your-trip?destination=bali` |
| `maldives` | Maldives. | 6/12 | 3 | 4 | 2 | 3 | 3 | 0 | `/plan-your-trip?destination=maldives` |
| `japan` | Japan. | 5/12 | 3 | 4 | 2 | 3 | 3 | 0 | `/plan-your-trip?destination=japan` |
| `switzerland` | Switzerland. | 8/12 | 3 | 4 | 2 | 3 | 3 | 0 | `/plan-your-trip?destination=switzerland` |
| `italy` | Amalfi Coast. | 3/12 | 3 | 4 | 2 | 3 | 3 | 0 | `/plan-your-trip?destination=italy` |
| `france` | France. | 5/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=france` |
| `dubai` | Dubai. | 5/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=dubai` |
| `thailand` | Thailand. | 4/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=thailand` |
| `vietnam` | Vietnam. | 6/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=vietnam` |
| `singapore` | Singapore. | 3/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=singapore` |
| `kashmir` | Kashmir. | 8/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=kashmir` |
| `kerala` | Kerala. | 6/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=kerala` |
| `rajasthan` | Rajasthan. | 6/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=rajasthan` |
| `goa` | Goa. | 4/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=goa` |
| `ladakh` | Ladakh. | 4/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=ladakh` |
| `andaman` | Andaman Islands. | 8/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=andaman` |
| `new-zealand` | New Zealand. | 4/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=new-zealand` |
| `santorini` | Santorini. | 4/12 | 3 | 4 | 1 | 3 | 3 | 0 | `/plan-your-trip?destination=santorini` |

## 5. Content Integrity Note

- All visa/entry notes are general, non-binding guidance directing travellers to official government/embassy portals (with Ladakh inner-line permit and Andaman Restricted Area Permit noted as general reminders).
- No fabricated hotel names, guaranteed weather claims, fake review scores, or unverified safety assurances are present.
