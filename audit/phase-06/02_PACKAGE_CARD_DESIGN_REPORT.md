# 02 — Package Card Design Report

**Component:** `src/components/PackageMarketplaceCard.tsx`  
**Styles:** `src/styles/phase06.css`

## 1. Supported Reusable Variants

| Variant | Layout | Usage |
| --- | --- | --- |
| `grid` | Vertical card (`16/10` media, full metadata, highlights, inclusions, compare + explore footer) | Default 2-col (`1024–1619px`) / 3-col (`≥1620px`) / 1-col (`≤680px`) marketplace grid |
| `compact` | Horizontal card (`300px` media left on desktop, `240px` ≤1100px, stacked ≤680px) with `3` highlights + `hotelCategory` | Desktop List view toggle |
| `featured` | Editorial card showing `hotelCategory` and expanded inclusions | Future homepage/campaign highlights |
| `related` | Vertical card mirroring `grid` spacing | `You might also consider` strip when `1–3` results match |
| `saved` | Streamlined vertical card omitting summary/highlights/inclusions | Compact saved-collection contexts |

## 2. Information Hierarchy & Truthful Presentation

Each standard marketplace card presents:
1. **Image frame (`16/10`)** — Hover zoom (`scale(1.04)`, reduced-motion respected), single category pill (e.g., `HONEYMOON`), top-right circular wishlist button (`aria-pressed`).
2. **Location & Duration meta** — `formatLocation(destination.name, country) · {N}N / {M}D · {Domestic|International}` (no duplicated `Japan, Japan` labels).
3. **Editorial title** — Cormorant Garamond (`27px` grid / `30px` compact) linking directly to `/packages/:slug`.
4. **Concise summary & highlights** — `2` highlights (`grid`/`related`) or `3` (`compact`) with crisp `Check` icons.
5. **Sample inclusions row** — Truthful icons for `Transfers`, `Daily breakfast`, and `Flights excl.` (plus `Handpicked boutique 4-star stays` on `compact` and `featured`).
6. **Footer** — `ILLUSTRATIVE FROM` / `₹1,28,000 / person` alongside `Compare` toggle (`+` / `Added`, disabled at `3/3`) and primary `Explore ->` CTA.

## 3. Anti-Pattern Discipline

- **Zero fake discounts or crossed-out prices.**
- **Zero fabricated star ratings, review counts, or urgency tags** ("Only 2 seats left!").
- **Zero badge clutter** (single category chip over imagery).
- **Clear illustrative basis** without visually crowding the card body.

## 4. Visual Verification

- `audit/phase-06/screenshots/packages-marketplace-1440.png` — Grid cards beside sticky sidebar above the fold.
- `audit/phase-06/screenshots/packages-compact-1440.png` — Horizontal compact list cards.
- `audit/phase-06/screenshots/packages-mobile-390.png` — Single-column mobile card framing.
