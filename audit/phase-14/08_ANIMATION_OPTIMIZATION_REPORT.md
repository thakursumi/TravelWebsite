# 08 — Animation & Motion Optimization

**Phase:** 14 of 16

- **Global reduced-motion wrapper:** `<MotionConfig reducedMotion="user">` wraps the entire SPA in [App.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/App.tsx).
- **GPU-composited properties:** Hero crossfades (`opacity`, `scale`), reveal variants (`opacity`, `y` transform), and drawer slides (`transform: translateX`) avoid layout-triggering width/height/top/left animations.
- **Skip-link instant focus:** Removed CSS transition on `.skip-link` so keyboard navigation appears with zero delay.
- **No continuous background loops or heavy video hero assets.**
- **Mobile drawer safety:** Admin sidebar toggles `visibility: hidden` & `pointer-events: none` when closed on `≤960px`.
