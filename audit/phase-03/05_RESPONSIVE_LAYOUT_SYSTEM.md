# Phase 03 — 05 Responsive Layout System

## Containers & Breakpoints (`src/styles/tokens.css` & `base.css`)
- **Containers:** `--container-wide: 1440px`, `--container-editorial: 1280px`, `--container-reading: 760px`
- **Fluid Gutter:** `--gutter: clamp(1.25rem, 5.6vw, 5.5rem)`
- **Spacing Rhythm:** 8px scale (`--space-1` `0.25rem` through `--space-24` `6rem`), `--space-section: clamp(4rem, 7.5vw, 6.75rem)`
- **Radii:** Sharp editorial frames (`0px`–`2px`), subtle control radius (`3px`), circular pills (`999px`) for icon buttons/chips/carousel controls.
- **Z-Index Hierarchy:** `sticky (20)` -> `header (80)` -> `mobile-nav (110)` -> `overlay (120)` -> `drawer (130)` -> `lightbox (150)` -> `toast (170)`.
- **Ultrawide (`1920px` / `2560px`):** All primary editorial sections, hero content, hero meta bar, and Journey Finder cap cleanly inside `1440px` (`home-2560.png`).
- **Narrow Mobile (`320px`–`360px`):** `.brand` scales down to `118px`, `.nav-actions` tightens gap, hero stacks vertically with full-width `WHERE TO?` & `YOUR BUDGET`, `40–44px` hit targets, `16px` form inputs (`0` overflows across all 55 checks).
- **Breakpoints Verified:** `320`, `360`, `375`, `390`, `414`, `768`, `1024`, `1280`, `1440`, `1920`, `2560`.
