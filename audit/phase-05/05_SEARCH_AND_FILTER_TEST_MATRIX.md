# 05 — Search and Filter Test Matrix

**Route Tested:** `/destinations` and cross-links to `/packages` and `/plan-your-trip`  
**QA Evidence:** `audit/phase-05/results/phase-05-qa.json` (`task-430`), `src/lib/filters.test.ts` (6/6 passed)

## 1. Catalogue Filter & URL Synchronization Tests

| Case | URL / Action | Normalizer / Logic | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- |
| Default load | `/destinations` | All filters empty | `18` cards, `18 places to explore` | 18 cards rendered | PASS |
| Quick pill: India | Click `India` | `normalizeDestinationKindParam('India')` → `?type=India` | `6` domestic cards | 6 cards (`kashmir`, `kerala`, `rajasthan`, `goa`, `ladakh`, `andaman`) | PASS |
| Quick pill: International | Click `International` | `?type=International` | `12` international cards | 12 cards | PASS |
| Combined filters | `?type=India&month=November` | Kind + `isRecommendedMonth()` | Matching India winter destinations | Exact subset rendered with active `<FilterChip>` pills | PASS |
| Page reload persistence | Reload filtered URL | Read from `useSearchParams()` | Same cards & active chips survive reload | Identical state restored | PASS |
| Text search | Type into search input | `replace: true` on `?q=`; matches name/country/region/tagline | Instant filtering without flooding history | Verified | PASS |
| Clear search | Click inline `×` button | Deletes `q` param | Restores previous result set | Verified | PASS |
| Style empty state | `?style=Wildlife` | `normalizeStyleParam` | Empty state (`No places match just yet.`) + reset action | Verified | PASS |
| Reset all | Click `Reset all` / `Clear filters` | `setParams({})` | Returns to all `18` destinations | Verified | PASS |
| Invalid URL params | `?type=bogus&region=Mars&month=Smarch&style=Invalid` | Normalizers fall back cleanly to `''` / `'All destinations'` / `'All regions'` | No crash; displays full catalogue | Verified (unit + runtime) | PASS |
| Case-insensitive region/style/month | `?month=april&style=honeymoon&region=europe` | Case-insensitive matchers in `src/lib/filters.ts` | Canonical label restored | Verified (`filters.test.ts`) | PASS |

## 2. Mobile Filter Drawer (`390×844`)

| Interaction | Expected Result | Actual Result | Status |
| --- | --- | --- | --- |
| Open `Filter destinations` button | Animated drawer opens, `aria-modal="true"`, body scroll locked, focus moves inside | Verified (`destinations-mobile-sheet-390.png`) | PASS |
| Change `Domestic or international` to `India` | Live apply button updates to `SHOW 6 PLACES` (CSS uppercase) | Matched `/Show 6 places/i` | PASS |
| Tap `Show 6 places` | Closes drawer, renders 6 filtered cards, restores focus | Verified | PASS |
| Escape key | Closes drawer & unlocks body scroll | Implemented & keyboard-wired (`useEffect`) | PASS |
| Reset button inside sheet | Clears all filter params immediately | Verified via handler (`reset`) | PASS |

## 3. Outbound Context Preservation (All 18 Destinations)

Verified programmatically across all 18 `/destinations/:slug` pages in `phase-05-qa.json`:

| Outbound Link Type | URL Pattern | Verified Across 18/18? |
| --- | --- | --- |
| Plan a trip CTA (hero + bottom) | `/plan-your-trip?destination=<id>` | **18 / 18 PASS** |
| Travel style tags | `/packages?destination=<id>&style=<Style>` | **18 / 18 PASS** (e.g., `bali` → 4 links, `japan` → 4, `santorini` → 3) |
| Seasonal month pills | `/packages?destination=<id>&month=<Month>` | **18 × 12 = 216 links PASS** |
| Signature experiences rows | `/packages?destination=<id>` | **18 / 18 PASS** |
| `All {Name} journeys` link | `/packages?destination=<id>` | **18 / 18 PASS** |

## 4. Note on Browser Back/Forward History

Search typing (`onChange`) intentionally passes `{ replace: true }` so each keystroke does not pollute the browser Back stack. Dropdown changes, quick pill clicks, clear button, and filter resets push history entries (`replace: false`) so Back/Forward restores prior filter combinations cleanly.
