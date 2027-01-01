# 06 — Package Comparison Report

**Component:** `src/components/PackageCompare.tsx`  
**Persistence:** Client-local `localStorage` key `'aurelia-compare'` (array of canonical package IDs, deduplicated, sanitized against `VALID_PKG_IDS`, capped at `3` entries)

## 1. User Flow & Safeguards

1. **Selection:** Clicking `Compare` on any marketplace or recommendation card adds/removes the journey (max `3`). Toast notification confirms count (`Added to comparison (N/3)`). When `3` are selected, remaining `Compare` buttons disable with tooltip `Maximum 3 journeys can be compared`.
2. **Floating Tray:** Appears smoothly at the bottom edge once `≥ 1` journey is selected (with `padding-bottom: 84px` added to `.pkg-page-has-tray` so footer/cards remain reachable). Displays thumbnail pills with remove `×`, `Clear`, and `Compare N journeys` CTA (`Select 1 more` disabled when only `1` selected).
3. **Side-by-Side Modal (`role="dialog"`, `aria-modal="true"`):**
   - Fullscreen sheet on `≤680px`, centered `1140px` modal on desktop.
   - Keyboard accessible: focus moves to close button on open, Tab trap (`keepFocusInside`), `Escape` dismisses, focus restores on close, body scroll locked.
   - Sticky left `Attribute` column on horizontal scroll.
   - Header per journey shows photo, title, `Details ->`, `Plan trip ->` (`/plan-your-trip?destination=<id>`), and `Remove`.
4. **Honest Attribute Comparison (`14` rows):**
   - `Destination`, `Region & type`, `Duration`, `Illustrative price`, `Primary category`, `Travel styles`, `Key highlights`, `Accommodation`, `Meals`, `Transfers`, `Flights`, `Sample inclusions`, `Exclusions`, `Visa notes`.
   - `Lowest indicative estimate` badge appears ONLY when `≥ 2` selected packages have differing prices (never declared subjectively "Best").
   - **`Show differences only` toggle:** Verified in Playwright (`task-553`) to filter the `14` rows down to the **`7` differing rows** for *Romantic Bali Escape*, *Swiss Alpine Discovery*, and *Japan in Bloom*.
5. **Local Storage Honesty:** Modal footnote states clearly that estimates and comparison selections are stored locally in the browser and depend on dates/availability.

## 2. Visual Polish Applied After Screenshot Review

During inspection of `packages-compare-modal-1440.png` and `packages-grid-tray-1440.png`:
- Stacked `.pkg-compare-badge` cleanly *below* `₹1,28,000 / person` (`display: flex; width: fit-content; margin-top: 6px;`) to eliminate tight spacing next to `person`.
- Styled `thead th.pkg-compare-label-col` (`Attribute`) to match the sticky left `tbody th` column surface and uppercase muted typography.
- **Toast / tray overlap fix:** Lifted `.ui-toast-region` to `bottom: 84px` via `body:has(.pkg-compare-tray) .ui-toast-region` in `src/styles/phase06.css` after noticing comparison confirmation toasts sat directly over the gold `COMPARE 3 JOURNEYS ->` CTA inside the sticky tray. Re-verified visually in `packages-grid-tray-1440.png`.
