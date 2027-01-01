# 04 — Advanced Filter Test Matrix

**Files:** `src/lib/filters.ts`, `src/lib/packages.ts`, `src/pages/PackagesPage.tsx`  
**QA Runs:** Vitest (`18/18` passed) + Playwright (`task-553` passed)

## 1. Exposed Filter Controls & URL Contract

| Filter | URL Key | Canonical Values / Parser | UI Control |
| --- | --- | --- | --- |
| Search query | `q` | Trimmed string | Top combobox + clear button |
| Journey type | `type` | `Domestic` / `International` (`normalizeTypeParam`) | Sidebar & mobile select |
| Destination | `destination` | 18 canonical IDs (`normalizeDestinationParam`, accepts slug/name/country case-insensitively) | Sidebar & mobile select |
| Region | `region` | 10 regions (`normalizeRegionParam`) | Sidebar & mobile select |
| Travel style | `style` | 8 canonical `TravelStyle` IDs (`normalizeStyleParam`) | Horizontal pill strip with live counts (`0`–`10`) |
| Budget preset | `budget` | `under-100k`, `100k-200k`, `over-200k` | Radio group (cleared automatically when custom range applied) |
| Custom price range | `minPrice`, `maxPrice` | Non-negative integer INR `0..2000000` (`normalizePriceParam`) | Numeric Min/Max inputs + `Apply price range` button (handles swapped `min > max` safely) |
| Duration | `duration` | `short` (`1–5d`), `week` (`6–8d`), `long` (`9+d`) | Radio group |
| Preferred month | `month` | 12 months (`isRecommendedMonth()` supporting cross-year & split ranges) | Sidebar & mobile select |
| Sort order | `sort` | `recommended`, `low`, `high`, `duration`, `duration-desc`, `alpha` | Top bar select & mobile sheet select |

*Uniform fields omitted as filters (`hotelCategory`, `mealsIncluded`, `transferIncluded`, `flightIncluded`) are documented honestly inside the sidebar until varied supplier data exists in Phase 09.*

## 2. Verified Matrix Results

| Test Case | Input / Action | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| Canonicalization + unknown drop | `/packages?destination=Bali&bogus=123&sort=invalid` | Redirects via `replace` to `/packages?destination=bali` | Verified exact URL params | PASS |
| Reload persistence | Reload `/packages?destination=bali` | `1` card + active `<FilterChip>` restored | Verified | PASS |
| Price boundary exact min | `minPrice=62000&maxPrice=62000` | `['goa-slow-coast']` | Exact match | PASS (Vitest) |
| Swapped price bounds | `minPrice=150000&maxPrice=100000` | Treated as `100k..150k` safely | All results within range | PASS (Vitest) |
| Custom price range E2E | `/packages?minPrice=100000&maxPrice=140000` | `5` journeys | `5` cards rendered | PASS (Playwright) |
| Invalid price inputs | `-500`, `120k`, `abc`, `99999999` | Ignored (`null`) | Verified | PASS (Vitest) |
| Empty state + smart recovery | `/packages?destination=bali&budget=over-200k` | `0` results + `Any destination (6 journeys)` + `Broaden budget range (1 journey)` | Rendered & click recovered | PASS (Playwright) |
| Similar recommendations | Filtered to `1–3` results (`destination=bali`) | `3` deterministic non-self similar cards | `3` cards in `.pkg-rec-grid` | PASS (Playwright) |
| Mobile filter drawer (`390px`) | Open sheet, pick `Domestic`, Escape | Button shows `SHOW 6 JOURNEYS`, Escape closes cleanly | Matched `/Show 6 journeys/i`, closed | PASS (Playwright) |
| Duplicate radio groups | Desktop vs mobile mounted simultaneously | Unique `name` prefixes (`desktop-pkg-*`, `mobile-pkg-*`) | Applied in `PackagesPage.tsx` | PASS |
| Filtered SEO directive | `/packages` vs `/packages?destination=bali` | `index, follow` vs `noindex, follow` | Verified exact `<meta name="robots">` | PASS (Playwright) |
