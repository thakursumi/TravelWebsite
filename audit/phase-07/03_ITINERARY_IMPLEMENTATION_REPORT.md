# 03 — Itinerary Implementation Report

**Component:** `#itinerary` timeline in `src/pages/PackageDetailPage.tsx`  
**Data Source:** `pkg.dayWiseItinerary` (`src/data/travel.ts`)

## 1. Key Capabilities

- **Multi-open state:** Uses `Set<number>` initialized with Day `1` expanded (`new Set([1])`) and resets cleanly when navigating between package slugs.
- **Expand all / Collapse all toggle:** Single dynamic button switches between `Expand all` (opens all `N` days) and `Collapse all` (closes all days). Verified in Playwright on *Romantic Bali Escape*: `1` open → `6` open → `0` open.
- **Visual progression rail:** Left vertical `1px` border with circular timeline nodes (`pd-day-dot`) shifting from outlined gold to filled deep teal when expanded.
- **Contextual day badges (derived strictly from package data):**
  - Destination location pin (`destination.name`)
  - Meal plan (`pkg.mealsIncluded`) displayed on Days `2..N`
  - `Private transfer` displayed on Day `1` (arrival) and Day `N` (departure) when `pkg.transferIncluded === true`
- **Honest labeling:** Eyebrow states `CUSTOMIZABLE SAMPLE ITINERARY` and copy notes every stop/pace can be adapted during quotation. Zero fabricated flight numbers, hotel names, or confirmed schedules.
- **Direct PDF action:** Inline `PDF` button sits next to `Expand all` for convenient export right from the itinerary section.
- **Day-count integrity:** Automated Vitest check guarantees `dayWiseItinerary.length === durationDays` with sequential `1..N` numbering across all `18/18` packages (`4` to `10` days).
