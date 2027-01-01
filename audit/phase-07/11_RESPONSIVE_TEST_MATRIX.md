# 11 — Responsive Test Matrix

**Tool:** Playwright Chromium (`audit/phase-07/results/phase-07-qa.json`, `task-634` + `task-650`)  
**Viewports Tested (`11`):** `320px`, `360px`, `375px`, `390px`, `414px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, `2560px`

## 1. Overflow Matrix (`22 / 22 PASS`)

| Viewport | `/packages/romantic-bali-escape` | `/packages/new-zealand-southern-light` |
| --- | --- | --- |
| `320px` | `overflowX: false` | `overflowX: false` |
| `360px` | `overflowX: false` | `overflowX: false` |
| `375px` | `overflowX: false` | `overflowX: false` |
| `390px` | `overflowX: false` | `overflowX: false` |
| `414px` | `overflowX: false` | `overflowX: false` |
| `768px` | `overflowX: false` | `overflowX: false` |
| `1024px` | `overflowX: false` | `overflowX: false` |
| `1280px` | `overflowX: false` | `overflowX: false` |
| `1440px` | `overflowX: false` | `overflowX: false` |
| `1920px` | `overflowX: false` | `overflowX: false` |
| `2560px` | `overflowX: false` | `overflowX: false` |

## 2. Breakpoint Behavior

- **`>1120px`:** Asymmetric 3-photo gallery mosaic (`1.55fr 1fr`), 6-col facts strip, `1fr 370px` layout with sticky `#enquire` sidebar, 3-col highlights, 2-col route list, horizontal stay card.
- **`≤1120px`:** 3-col facts strip, `330px` sidebar, 2-col highlights.
- **`≤980px`:** Single-column content stacked above `#enquire` form; compact fixed bottom mobile action bar (`FROM ₹X`, Save, PDF, `Enquire`); toast lifted to `bottom: 76px`; `.pd-page { padding-bottom: 68px }`.
- **`≤720px`:** Full-width single-image hero (`padding-top: 63px` flush beneath mobile navbar), 1-col facts, highlights, route, stay, inclusions, and notes; compact day-accordion padding.

## 3. Accessibility Notes

- Lightbox and accordions implement proper ARIA roles, `aria-expanded`, `aria-pressed`, `aria-current="location"` on active section nav, focus trap, Escape close, and reduced-motion support via `useReducedMotion()`.
- Physical iOS Safari / Android Chrome device testing was not run in this environment.
