# Phase 04 — 02 Navigation Component Report

**Component:** [src/components/Header.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Header.tsx) (re-exported via [Shared.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx)).

- **Desktop Mega Menus:** `Destinations` (`12` International + `6` India + featured `Santorini, Greece` photographic card) and `Journeys` (`8` Travel Styles + `4` Signature Journeys with duration/indicative INR price + Bespoke Planning callout card).
- **Bug Fixed During QA:** Clicking the chevron immediately after `mouseenter` previously raced and toggled the menu closed; added `lastHoverOpenRef` (`350ms` debounce guard) so hover+click keeps the panel cleanly open.
- **Mobile Navigation (`≤820px`):** Full-screen deep-teal drawer with expandable `Destinations` and `Journeys` accordions, body scroll lock, focus trap (`keepFocusInside`), `Escape` dismissal, search/wishlist access, and `Design my journey` CTA.
- **Visual Fix Verified:** Raised specificity on `.mobile-nav nav .mobile-sublinks a` (`14px` Manrope) so sublinks never inherit `44px` serif display styles.
- **Verified:** `#mega-destinations`, `#mega-journeys`, Escape close, and mobile accordion expansion all passed in Playwright.
