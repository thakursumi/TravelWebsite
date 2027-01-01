# Phase 03 — 06 Motion Design Guidelines

**Preset Module:** [src/lib/motion.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/motion.ts)  
**Dependency Used:** Existing `framer-motion@^11.18.2` (`0` new packages installed; GSAP intentionally deferred).

## Core Tokens
- **Editorial Easing:** `EASE_EDITORIAL = [0.22, 0.8, 0.24, 1]` (smooth confident deceleration, zero overshoot/bounce)
- **Durations:** `fast: 0.18s`, `base: 0.28s`, `reveal: 0.55s`, `heroCrossfade: 0.70s`
- **GPU-Only Rule:** Animate `transform` and `opacity` exclusively; never animate `width`/`height`/`top`/`left` on scroll or hero transitions.
- **LCP Safety:** Above-the-fold hero headline, subtitle, and CTAs render immediately at `opacity: 1` (zero entrance delay hiding content on load).
- **Presets Exported:** `revealVariants`, `imageRevealVariants`, `drawerVariants`, `modalVariants`, `toastVariants`, `TRANSITION_EDITORIAL`.
- **Interactive Micro-Interactions:** Subtle gold editorial underline sweep on `.text-link`, gentle `translateY(-5px)` card lift, slow photo zoom (`1.045×`), animated `layoutId` tab underline in `Tabs`, toast slide/fade, smooth slide-over `WishDrawer`, `SearchDialog` fade-lift.
- **Reduced Motion:** Global `<MotionConfig reducedMotion="user">` in [src/App.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/App.tsx) plus CSS `@media (prefers-reduced-motion: reduce)` and `useReducedMotion()` guards in `Reveal`, `ToastProvider`, and `Hero`.
