# Phase 02 — 03 Filter & Search Regression Report

**Single Source of Truth Created:** [src/lib/filters.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/filters.ts)  
**Unit Test Suite Added:** [src/lib/filters.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/filters.test.ts) (6 test groups, all passing)

## Canonical Parameter Normalization

| Parameter | Canonical Values | Legacy / Invalid Handling |
| --- | --- | --- |
| `destination` | `destination.id` (e.g. `bali`, `italy`, `santorini`, `new-zealand`) | Resolves ID, slug, display name, country case-insensitively (`"Bali"` -> `"bali"`, `"Amalfi Coast"` -> `"italy"`, `"Greece"` -> `"santorini"`); unknown -> stripped |
| `region` | Exact dataset region (e.g. `Europe`, `Southeast Asia`) | Case-insensitive match; `"All regions"` / invalid -> stripped |
| `type` | `Domestic` \| `International` | Case-insensitive; invalid -> stripped |
| `style` | 8 `TravelStyle` IDs (`Honeymoon`, `Luxury`, `Family`, `Adventure`, `Culture`, `Wellness`, `Wildlife`, `Group`) | Case-insensitive; invalid -> stripped |
| `budget` | `under-100k` \| `100k-200k` \| `over-200k` | Case-insensitive; `"bogus"` -> stripped |
| `duration` | `short` \| `week` \| `long` | Case-insensitive; invalid -> stripped |
| `month` | Full English month name (`January`–`December`) | Case-insensitive; invalid -> stripped |
| `sort` | `recommended` \| `low` \| `high` \| `duration` \| `alpha` | Case-insensitive; default omitted cleanly; `"hack"` -> `recommended` |

## Verified Regression Scenarios

| Scenario | Before Phase 02 | After Phase 02 | Status |
| --- | --- | --- | --- |
| Homepage Journey Finder -> Bali | `/packages?destination=Bali`, select stuck on `"All destinations"` | `/packages?destination=bali`, select displays `Bali`, `"1 thoughtfully planned journey"` | **PASS** |
| Shared legacy link `/packages?destination=Bali&budget=bogus&sort=hack` | Kept dirty/mismatched params | Normalized cleanly to `/packages?destination=bali` | **PASS** |
| Browser Back after changing filter (`bali` -> `santorini`) | Broken (`replace: true`) | Back restores `/packages?destination=bali` | **PASS** |
| `/packages?destination=italy` | Returned `["Amalfi by the Sea", "Santorini, White & Blue"]` | Returns `["Amalfi by the Sea"]` only | **PASS** |
| `/packages?destination=santorini` | Did not exist | Returns `Santorini, White & Blue` (`GREECE`, `santorini.jpg`) | **PASS** |
| `/destinations` filter `"Bali"` + refresh | URL unchanged; reload reset to `17` | URL `?q=Bali`, reload keeps `"1 place to explore"` | **PASS** |
| `/destinations/bali` travel style link `Honeymoon` | `/packages?style=Honeymoon` (dropped Bali) | `/packages?destination=bali&style=Honeymoon` | **PASS** |
| `PackageFilterControls` remount bug | Nested inline component remounted on every keystroke | Hoisted outside `PackagesPage` | **PASS** |
| Global Search overlay | Title-only match | Matches title, country, region, summary, category; clears query on close | **PASS** |
| `/packages` search input a11y label | Duplicate `"Search journeys Search journeys"` | Single `<label htmlFor="packages-search-input">` | **PASS** |
