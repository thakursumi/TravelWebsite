# 03 — Mobile UI Fix Report

**Phase:** 14 of 16

## 1. Key Mobile Fixes Carried & Verified Through Phase 14

- **Mobile Hero Image Right-Sizing (Phase 13):** `390px` viewports fetch `hero-amalfi-coast-640.jpg` (`88.4 kB`) instead of `1672w` (`660.4 kB`, **`-86.6%`**).
- **Mobile Admin Navigation Drawer (Phase 10):** Closed drawer sets `visibility: hidden; pointer-events: none` below `960px` so it never catches tab focus or flashes on resize.
- **Mobile CRM Menu Button & Ref Column (Phase 11):** Added `flex-shrink: 0` on `.adm-menu-btn` and `white-space: nowrap` on lead reference IDs.
- **Customer Portal Currency Wrapping (Phase 12):** Added `whiteSpace: 'nowrap', flexShrink: 0` on line-item pricing inside `QuotationPortalPage.tsx`.
- **Small Android `320–360px` Controls:** Verified `40×40px` min hit area on `.header-icon` / `.mobile-menu-button` in [base.css](file:///Users/sumitthakur/Documents/TravelWebsite/src/styles/base.css).
- **First-Paint Visibility (Phase 14):** Adjusted `PageTransition` initial opacity from `0` to `0.92` (`duration: 0.28s`) so mobile users never stare at a blank flash during route switches.
