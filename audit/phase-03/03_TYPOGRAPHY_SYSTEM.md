# Phase 03 — 03 Typography System

## Font Pairing Decision
Retained **`Cormorant Garamond`** (editorial serif, weights `400/500/600` normal & italic) paired with **`Manrope`** (clean humanist sans, weights `400/500/600/700`). It delivers distinctive luxury-magazine poise with superior small-size legibility compared to high-stroke Bodoni Moda / Playfair Display, and warmer character than generic Inter.

## Fluid Responsive Token Scale (`src/styles/tokens.css`)

| Token | Value | Role |
| --- | --- | --- |
| `--text-hero` | `clamp(2.75rem, 7.6vw, 7rem)` | Homepage cinematic hero `<h1>` |
| `--text-page-title` | `clamp(2.75rem, 6.2vw, 6.25rem)` | Interior page heroes |
| `--text-section` | `clamp(2.35rem, 4.8vw, 4.5rem)` | Editorial section `<h2>` |
| `--text-subsection` | `clamp(1.75rem, 3vw, 2.75rem)` | Detail/planner/article subheadings |
| `--text-card-title` | `clamp(1.4rem, 1.8vw, 1.85rem)` | Package/destination/journal titles |
| `--text-lead` | `clamp(1.125rem, 1.6vw, 1.5rem)` | Editorial manifesto & summary leads |
| `--text-body` | `0.9375rem` (`15px`) | Primary body paragraphs |
| `--text-body-sm` | `0.875rem` (`14px`) | Secondary copy & card descriptions |
| `--text-ui` | `0.8125rem` (`13px`) | Control labels, toasts, cards |
| `--text-label` | `0.75rem` (`12px`) | Nav items, breadcrumbs, tabs, chips |
| `--text-eyebrow` | `0.6875rem` (`11px`) | Tracked uppercase eyebrows (`0.16em`) |
| Mobile form inputs (`≤600px`) | **`16px`** | Eliminates iOS Safari auto-zoom on focus |

## Progress Measured vs Phase 01
- Phase 01 baseline: `120` homepage nodes `<11px` (smallest **`6–7px`** on mobile).
- Phase 03 verified: **`0` nodes below `10px`** (all critical eyebrows, coordinates, buttons, links, inclusions, metadata `11–12px`; body `13–15px`). Note: a few legacy CSS selectors still hold `10px` (to be lifted cleanly when formatting `styles.css` in Phase 06/14 alongside self-hosted WOFF2).
