# 11 — Responsive Test Report

**Tool:** Playwright Chromium (`audit/phase-08/results/phase-08-qa.json`, `task-705`)  
**Viewports Tested (`11`):** `320px`, `360px`, `375px`, `390px`, `414px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, `2560px`

## 1. Overflow Matrix (`22 / 22 PASS`)

| Viewport | `/plan-your-trip` | `/contact` |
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

## 2. Breakpoint Behavior & Accessibility

- **`>1180px`:** 3-column concierge planner (`230px` rail + center card + `260px` live `Trip snapshot` sidebar); 3-column Contact pathways; `0.9fr / 1.1fr` Contact layout.
- **`≤1180px`:** Hides right summary sidebar cleanly, keeping 2-column progress rail + card.
- **`≤860px`:** Single-column planner card with visible mobile `Clear draft` button; Contact pathways & form stack vertically.
- **`≤620px`:** 2-column destination/mood tiles, 1-column form fields & budgets, `16px` mobile inputs preventing iOS zoom, full-width Prev/Continue flex buttons.
- **Accessibility:** `aria-pressed` on tiles/pills/moods/budgets, `aria-current="step"`, `role="tablist"` / `role="tab"` on Contact mode switch, `role="alert"` inline errors, `role="status"` draft/success banners, autocomplete attributes (`name`, `tel`, `email`), reduced-motion support via `useReducedMotion()`.
- **Untested:** Physical iOS Safari / Android Chrome devices.
