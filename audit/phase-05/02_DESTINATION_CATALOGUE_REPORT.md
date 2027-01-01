# 02 — Destination Catalogue Report

**Route:** `/destinations`  
**Component:** `src/pages/DestinationsPage.tsx` (`9.50 kB` / `3.12 kB` gzip)  
**Styles:** `src/styles/phase05.css`

## 1. Visual & UX Composition

The `/destinations` catalogue page follows the Phase 03 design system and Phase 04 luxury editorial direction:

1. **Cinematic Page Hero** — Sunlit Italian coastline (`/images/destinations/italy.jpg`, eager-loaded), dark protective gradient shade, dynamic eyebrow `A COLLECTION OF 18 PLACES` (derived from `destinations.length`), Cormorant Garamond heading `Somewhere to begin.`, supporting copy, and subtle `AURELIA JOURNEYS` mark.
2. **Quick Category Pills** — `All destinations`, `International`, `India` toggle pills with `aria-pressed` state syncing directly with `?type=` URL query parameter.
3. **Search & Desktop Filter Toolbar** — Real-time text search (`?q=`, matching `name`, `country`, `region`, and `tagline` using `replace` navigation) with inline clear (`×`) button, plus 4 accessible `<select>` controls:
   - Domestic / International (`?type=`)
   - Region (`?region=`, 10 regions derived dynamically from `destinations`)
   - Travel style (`?style=`, 8 styles from `travelStyles`)
   - Best travel month (`?month=`, 12 months evaluated through `isRecommendedMonth()`)
4. **Mobile Filter Drawer (`≤820px`)** — Desktop selects collapse into a full-width `Filter destinations (N)` button opening an animated slide-over drawer (`role="dialog"`, `aria-modal="true"`, Escape close, focus trap & focus restoration, body scroll lock) with `Reset` and live count `Show N places` apply button.
5. **Active Filter Chips Bar** — Renders Phase 03 `<FilterChip>` pills for every active filter/search plus `Reset all`.
6. **Live Result Count** — `aria-live="polite"` status using `pluralize()` (`1 place` vs `18 places`).
7. **Uniform 3-Column Editorial Grid** — Responsive `3 → 2 (≤1100px) → 1 (≤600px)` uniform-height cards (`390px` desktop, `310px` mobile) via `DestinationCard` with `showMeta`.
8. **Empty State** — Honest `No places match just yet.` prompt with `Clear filters` recovery action when combined filters match zero destinations (e.g. `?style=Wildlife` or nonsensical `?q=`).
9. **Planning Conversion Banner** — Deep teal editorial banner linking to `/plan-your-trip` with `/images/experiences/amalfi-yacht.jpg`.

## 2. DestinationCard Metadata Polish (Caught & Fixed During Visual QA)

During visual inspection of `audit/phase-05/screenshots/destinations-cards-1440.png`:

- **Defect found:** Inline `span:not(:last-child)::after { content: '·' }` left a trailing dot at the end of line 1 on cards with longer season strings (`Maldives`, `Japan`, `Switzerland`, `France`), causing uneven 1-line vs 2-line heights between adjacent cards (`Bali` vs `Maldives`).
- **Fix applied:** Split `.destination-meta-row` in `src/components/Shared.tsx` and `src/styles/phase05.css` into two consistent rows:
  - Row 1 (`.destination-meta-primary`): `<bestTime> · <duration>`
  - Row 2 (`.destination-meta-secondary`): `<N> journey(s) · From ₹<min>` in `--color-accent-light` (`#F0D6B5`)
- **Result:** Clean alignment across every card in the 3-column grid with zero dangling separators. Re-verified visually in updated `destinations-cards-1440.png`.

## 3. Verified Live Screenshots

- `audit/phase-05/screenshots/destinations-catalogue-1440.png` — Hero, quick pills, toolbar, live count, top of grid.
- `audit/phase-05/screenshots/destinations-cards-1440.png` — Uniform 3-col cards with two-row metadata alignment.
- `audit/phase-05/screenshots/destinations-mobile-sheet-390.png` — Mobile filter drawer at `390px` viewport.

## 4. What Was Deliberately Excluded

- No pagination added for the 18-item catalogue (all 18 render smoothly without layout bloat or network round-trips; pagination belongs when catalogue scales via backend DB in Phase 07+).
- No fabricated ratings, review counts, popularity badges, or "limited availability" urgency banners.
