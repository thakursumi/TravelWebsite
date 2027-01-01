# 03 — Search Engine Implementation

**Module:** `src/lib/packages.ts` (`matchesPackageSearch`, `buildPackageSearchText`, `getPackageSearchSuggestions`)  
**UI:** `#marketplace-search` combobox in `src/pages/PackagesPage.tsx`

## 1. Indexed Fields (100% Real Source Data)

Every package's normalized haystack combines:
- `title`, `destination.name`, `country`, `region`, `type`
- `category` and `travelStyles`
- `summary`, `highlights`, `inclusions`
- `hotelCategory`, `mealsIncluded`
- Linked `destination.experiences`
- Every `dayWiseItinerary` title & description (`day 1..N`)

## 2. Matching Algorithm

1. **Normalization:** Lowercases text and collapses smart quotes, punctuation, dashes, and repeated whitespace (`normalizeText()`).
2. **Exact phrase check:** Fast substring hit when normalized haystack contains the full query.
3. **Multi-token AND matching:** Splits query into space-separated tokens so `"bali villa"` matches *Romantic Bali Escape* even when terms are non-adjacent.
4. **Lightweight typo tolerance:** For query tokens of length `≥ 5`, falls back to single-edit Levenshtein distance (`≤ 1`) against haystack words of length `≥ 4`. Verified against `"switzerand"` → *Swiss Alpine Discovery*.
5. **No paid/external dependency:** Runs in `< 1 ms` locally for 18 packages while preserving a clean function boundary ready for server-side SQL/full-text search in Phase 09.

## 3. Keyboard-Accessible Autocomplete

- ARIA combobox pattern (`role="combobox"`, `aria-expanded`, `aria-controls="pkg-search-suggestions"`, `role="listbox"`, `role="option"`, `aria-selected`).
- Suggests up to `7` ranked entries spanning Destinations, Travel Styles, and Journeys.
- Full keyboard navigation: `ArrowDown`, `ArrowUp`, `Enter` (navigates to package detail or applies canonical destination/style filter), `Escape` (dismisses).
- Outside-click dismissal (`mousedown` listener on document).
- Inline clear (`×`) button (`aria-label="Clear search query"`).
- Uses `setParams(..., { replace: true })` while typing so individual keystrokes do not clutter browser Back history.

## 4. Verified Test Cases

| Query | Input Type | Result | Status |
| --- | --- | --- | --- |
| `bali villa` | Multi-token AND | *Romantic Bali Escape* | PASS (Vitest) |
| `Campuhan` | Itinerary day description | *Romantic Bali Escape* | PASS (Vitest) |
| `ULUwatU` | Mixed case highlight | *Romantic Bali Escape* | PASS (Vitest + Playwright) |
| `switzerand` | 1-char typo (`≥5` chars) | *Swiss Alpine Discovery* | PASS (Vitest + Playwright) |
| `glacier express` | Phrase highlight | *Swiss Alpine Discovery* | PASS (Vitest) |
| `maldives lagoon` | Negative control | `false` / excluded | PASS (Vitest) |
| `bali` + `ArrowDown` + `Enter` | Autocomplete keyboard | Applies canonical destination or navigates to journey | PASS (Playwright) |
