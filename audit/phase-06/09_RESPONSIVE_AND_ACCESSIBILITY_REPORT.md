# 09 — Responsive and Accessibility Report

**Test Tool:** Playwright Chromium (`audit/phase-06/results/phase-06-qa.json`, `task-553`)  
**Target:** WCAG 2.2 AA  
**Viewports Tested (`11`):** `320px`, `360px`, `375px`, `390px`, `414px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, `2560px`

## 1. 11-Viewport Overflow Sweep (`22 / 22 PASS`)

| Viewport | `/packages` | `/packages?destination=bali` |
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

## 2. Accessibility Audit Checklist

| Area | Implementation | Status |
| --- | --- | --- |
| Search combobox | `role="combobox"`, `aria-expanded`, `aria-controls`, `role="listbox"`, `role="option"`, `aria-selected`, `ArrowUp`/`ArrowDown`/`Enter`/`Escape` | Verified |
| Unique radio groups | Prefixed names (`desktop-pkg-*` vs `mobile-pkg-*`) inside `<div role="radiogroup" aria-label="...">` | Verified |
| Toggle states | `aria-pressed` on style pills, grid/list toggle, save heart, and compare buttons | Verified |
| Live result count | `aria-live="polite"` on `.results-count` | Verified |
| Mobile filter sheet (`≤960px`) | `role="dialog"`, `aria-modal="true"`, Escape close, focus trap, focus restore, body scroll lock, `16px` inputs, `46–48px` touch targets | Verified (`packages-mobile-sheet-390.png`) |
| Comparison modal | `role="dialog"`, `aria-modal="true"`, Escape close, focus trap, focus restore, scroll lock, sticky left column on horizontal scroll | Verified (`packages-compare-modal-1440.png`) |
| FAQ accordion | `<button aria-expanded>` toggling animated `<motion.p>` panels | Verified |
| Reduced motion | `useReducedMotion()` guards card hover lift, compare tray slide, and modal motion | Verified |

## 3. Untested Scope

- Physical iOS Safari / Android Chrome testing was not performed (Playwright Chromium viewport emulation only).
- Automated Lighthouse/axe re-run on `/packages` remains queued for Phase 14/15.
