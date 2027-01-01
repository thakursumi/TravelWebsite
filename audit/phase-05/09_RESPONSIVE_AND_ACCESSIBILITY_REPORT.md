# 09 — Responsive and Accessibility Report

**Test Tool:** Playwright Chromium (`audit/phase-05/results/phase-05-qa.json` + post-polish verification)  
**Target Standard:** WCAG 2.2 AA  
**Viewports Tested (`11`):** `320px`, `360px`, `375px`, `390px`, `414px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, `2560px`

## 1. 11-Viewport Overflow Sweep (`33 / 33 PASS`)

| Viewport | `/destinations` | `/destinations/bali` | `/destinations/santorini` |
| --- | --- | --- | --- |
| `320px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `360px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `375px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `390px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `414px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `768px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `1024px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `1280px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `1440px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `1920px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |
| `2560px` | `overflowX: false` | `overflowX: false` | `overflowX: false` |

Re-checked after card metadata CSS fix at `320px`, `390px`, and `1440px` on `/destinations`: `overflowX: false`, `cardMetaCount: 18`, `errors: []`.

## 2. Responsive Breakpoints Summary

| Breakpoint | Key Layout Adaptation |
| --- | --- |
| `>1100px` | 3-col uniform catalogue grid, 12-col seasonal row, 3-col practical info grid, 3-col related destinations, inline desktop filter selects. |
| `≤1100px` | 2-col catalogue grid, 6-col seasonal grid (`2` rows), 2-col practical grid, 2-col related destinations. |
| `≤820px` | Desktop filter selects collapse into `Filter destinations` trigger opening mobile slide-over drawer; planning banner & gallery shift to compact grids; timeline header stacks. |
| `≤600px` | 1-col catalogue grid (`310px` card height), 3-col seasonal grid (`4` rows), 1-col facts/practical/related/gallery grids, full-width hero buttons, `clamp(54px, 14vw, 80px)` destination title. |

## 3. Accessibility Implementation & Verification

| Feature | Implementation | Status |
| --- | --- | --- |
| Hero CTA contrast over bright photos | Added `rgba(16, 39, 43, 0.46)` translucent backing + `backdrop-filter: blur(8px)` + `#F7F3EC` text/border on `section.destination-detail-hero .button-glass` | Verified visually (`destination-santorini-1440.png`) & computed style |
| Quick filter pills & Save buttons | Proper `aria-pressed` states | Verified |
| Screen-reader labels | `.sr-only` labels on search and all 4 `<select>` controls; explicit `aria-label` on clear, share, lightbox tiles, and all 216 seasonal month links | Verified |
| Live result count | `aria-live="polite"` on `.results-count` | Verified |
| Mobile filter drawer | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Escape key, Tab focus trap (`keepFocusInside`), focus restoration, body scroll lock | Verified (`destinations-mobile-sheet-390.png`) |
| Lightbox modal | `role="dialog"`, `aria-modal="true"`, `ArrowLeft`/`ArrowRight`, `Escape`, focus trap, focus restoration, body scroll lock | Verified (`lightboxPass: true`) |
| FAQ accordion | `<button aria-expanded>` toggling animated answer panels | Verified |
| Mobile form zoom prevention | `font-size: 16px` on `.filter-sheet-fields select` | Verified |
| Touch targets | `min-height: 46px–48px` on mobile filter button, hero buttons, drawer selects | Verified |
| Reduced motion | Shared `Reveal` and `PageTransition` honour `useReducedMotion()`; filter updates apply immediately with no artificial delay | Verified |

## 4. Untested / Deferred Accessibility & Device Scope

- No physical iOS Safari or Android Chrome device testing was performed in this environment (Playwright Chromium desktop/mobile viewport emulation only).
- Full automated axe/Lighthouse re-run on `/destinations` and `/destinations/:slug` should run during Phase 14/15 accessibility & performance audits.
