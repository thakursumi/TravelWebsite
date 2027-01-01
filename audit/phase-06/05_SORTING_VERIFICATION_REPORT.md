# 05 — Sorting Verification Report

**Implementation:** `filterAndSortPackages()` in `src/lib/packages.ts` + `normalizeSortParam()` in `src/lib/filters.ts`

## 1. Supported Deterministic Sort Options (`6 / 6 Verified`)

All sorting executes on numeric values (`priceFromINR`, `durationDays`) — never formatted currency strings — with explicit tie-breakers so order never flickers across renders:

| URL Value | UI Label | Primary Key | Tie-Breaker | Verified First Result (`type=International`) |
| --- | --- | --- | --- | --- |
| `recommended` (default) | Recommended | `featured` desc | Original catalog index asc | Featured journeys first (`Romantic Bali Escape`, …) |
| `low` | Price: Low to high | `priceFromINR` asc | `title` asc | `₹79,500` (*Singapore, City & Garden*) |
| `high` | Price: High to low | `priceFromINR` desc | `title` asc | `₹3,25,000` (*New Zealand, Southern Light*) |
| `duration` | Duration: Shortest first | `durationDays` asc | `priceFromINR` asc | `3N / 4D` (*Singapore, City & Garden*) |
| `duration-desc` | Duration: Longest first | `durationDays` desc | `priceFromINR` asc | `9N / 10D` (*New Zealand, Southern Light*) |
| `alpha` | Title: A to Z | `title.localeCompare()` | — | *Amalfi by the Sea* |

## 2. Omitted Unsupported Sort Criteria

As required by factual data integrity, **Popularity**, **Top Rated**, **Recently Added**, and **Live Availability** were deliberately NOT added because no verified analytics, review scores, timestamps, or supplier availability fields exist in the current catalogue.

## 3. URL & Filter Preservation

- Changing sort updates `?sort=` while keeping all active search, destination, region, style, budget, duration, and month parameters intact.
- Selecting `recommended` removes `?sort=` from the URL to maintain clean canonical links.
- Invalid `?sort=` parameters normalize safely back to `recommended`.
