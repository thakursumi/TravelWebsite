# 04 — Destination Data Consistency Report

**Sources Verified:** `src/types/index.ts`, `src/data/travel.ts`, `src/data/destinationExtras.ts`, `src/lib/filters.ts`, `src/data/travel.test.ts`

## 1. Automated Schema & Integrity Assertions

`src/data/travel.test.ts` (6 tests) + `src/lib/filters.test.ts` (6 tests) = **12/12 passing** in Vitest:

- Destination slugs unique (`18/18`)
- Package slugs unique (`18/18`)
- Every package `destinationId` resolves to an existing `Destination.id` (`18/18`)
- `santorini-white-and-blue` maps to `destinationId: 'santorini'`, `country: 'Greece'`, `heroImage: '/images/destinations/santorini.jpg'`
- Package galleries deduplicated (`18/18`)
- Every package `dayWiseItinerary.length === durationDays` with sequential `1..N` days
- Every package marked `samplePricing: true`, `currency: 'INR'`, `priceFromINR > 0`
- `isRecommendedMonth()` handles cross-year ranges (`December – March` includes `January`) and multi-window ranges (`March – May · October – November`)
- Every destination has matching `destinationExtras[d.id]` with non-empty `currency`, `languages`, `entryGuidance`, `gallery` (`≥ 2` items; actual `3` on all 18), and `faqs` (`≥ 1` item)

## 2. Catalogue Count & Labeling Fixes

| Issue | Previous State | Current Verified State |
| --- | --- | --- |
| Homepage vs catalogue count | Phase 01 saw 16 vs 17 | Both dynamically read `destinations.length` (`18`). |
| Duplicated country labels (`Japan, Japan`, `Maldives, Maldives`) | Displayed verbatim | `formatLocation(name, country)` deduplicates case-insensitively (`Japan`, `Maldives`, `Switzerland`, `France`, `Thailand`, `Vietnam`, `Singapore`, `New Zealand` vs `Bali, Indonesia`, `Amalfi Coast, Italy`, `Santorini, Greece`, etc.). |
| Eyebrow / card place labels | Domestic cards inconsistently repeated `India` | Domestic cards render `region` (e.g., `North India`, `South India`); international cards render `Country · Region` (e.g., `Indonesia · Southeast Asia`). |
| Singular/plural counts | Fixed plural (`1 places`, `1 journeys`) | `pluralize()` enforces `1 place` / `18 places` and `1 journey` / `2 journeys` across catalogue, mobile filter sheet, and detail hero CTAs. |
| Hardcoded Santorini → Italy bug | Phase 01 defect | Resolved in Phase 02 and verified in Phase 05 (`santorini` renders `Santorini, Greece`). |

## 3. Known Data Model Discrepancies / Notes (Non-Blocking)

1. **Italy slug vs display name:** `id: 'italy'`, `slug: 'italy'`, `name: 'Amalfi Coast'`. Preserved intentionally to avoid breaking existing bookmarked/indexed `/destinations/italy` URLs and sitemap entries. If renamed later, add a 301 redirect in `vercel.json`.
2. **FAQ depth asymmetry:** The first 5 flagship destinations (`bali`, `maldives`, `japan`, `switzerland`, `italy`) carry 2 FAQs each; the remaining 13 carry 1 FAQ each. Expanding all 18 to 3–4 editorial FAQs is a low-risk Phase 14 content enhancement.
3. **`Wildlife` style coverage:** `travelStyles` lists 8 styles including `Wildlife`, whereas `0` destinations currently tag `Wildlife` in `d.styles`. Filtering `/destinations?style=Wildlife` honestly displays the empty state (`No places match just yet.`) rather than mislabeling destinations.
4. **Domestic vs International split:** `6` Domestic (`India`) and `12` International (`18` total), verified programmatically from `d.domestic`.

## 4. Future Database / CMS Readiness

`Destination` and `DestinationPracticalInfo` map cleanly to normalized relational tables:

- `destinations` (`id` PK, `slug` UNIQUE, `name`, `country`, `region`, `domestic`, `hero_image`, `tagline`, `intro`, `best_time`, `duration`, `tip`, `coordinates`, `reviewed_at`)
- `destination_styles` (`destination_id` FK, `style_id` FK)
- `destination_experiences` (`destination_id` FK, `sort_order`, `title`)
- `destination_practical_info` (`destination_id` PK/FK, `currency`, `languages`, `climate_overview`, `transport`, `etiquette`, `entry_guidance`, `accessibility_note`)
- `destination_gallery` (`id` PK, `destination_id` FK, `sort_order`, `src`, `alt`, `attribution`, `is_conceptual`)
- `destination_faqs` (`id` PK, `destination_id` FK, `sort_order`, `question`, `answer`)
