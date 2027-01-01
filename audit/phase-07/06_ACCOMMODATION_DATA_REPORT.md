# 06 — Accommodation Data Report

**Section:** `#stay` (`Where you rest.`) in `src/pages/PackageDetailPage.tsx`

## 1. Current Verified Stay Data

Across all `18` sample packages in `src/data/travel.ts`:
- **`hotelCategory`:** `"Handpicked boutique 4-star stays"` (uniform across all `18` packages)
- **`mealsIncluded`:** `"Daily breakfast"`
- **`durationNights`:** Exact night count matching `durationDays - 1` (`3` to `9` nights)

## 2. Honesty & Anti-Fabrication Controls

- Zero invented hotel names, star-rating badges, room-size figures, or fake hotel partnerships.
- Section copy explicitly states: *"Specific hotel names, room categories and availability are selected and confirmed only during personalized quotation—no property is reserved or pictured as a confirmed partner here."*
- Companion photo alt text explicitly states: *"Illustrative hospitality mood for {Destination} (not a specific property)"*.
- Displays verified `durationNights`, `mealsIncluded`, and `destination.bestTime`.

## 3. Future Schema Extension (Phase 09 CMS/DB)

When confirmed supplier properties are onboarded in Phase 09, extend `TravelPackage` with an optional `stays?: { name: string; location: string; roomCategory: string; nights: number; mealPlan: string; amenities: string[]; verifiedImageUrl?: string }[]` array while preserving the current category-level fallback card cleanly.
