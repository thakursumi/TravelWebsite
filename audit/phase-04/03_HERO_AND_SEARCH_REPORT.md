# Phase 04 — 03 Hero & Search Report

- **Hero Composition:** Immediate `opacity: 1` LCP display (`<h1>`, subtitle `#F4EFE6`, champagne eyebrow `#F0D6B5`, primary gold & secondary text CTAs), layered top/side/bottom dark gradient scrim ensuring crisp legibility over all 4 slides.
- **Carousel Controls:** Prev/Next buttons, clickable slide dot tabs (`aria-selected`), `01 / 04` readout, Pause/Play toggle (`aria-pressed`), keyboard `ArrowLeft`/`ArrowRight`, touch swipe (>48px delta), `7s` autoplay disabled under `prefers-reduced-motion`.
- **Loading Strategy:** Only the active slide `<img>` mounts (`fetchPriority="high"` on slide 1); zero eager preloading of all 4 large hero JPEGs/PNGs. Graceful ocean gradient fallback (`hero-fallback-bg`) if image fails.
- **Journey Finder:** Canonical `d.id` destination values, `formatLocation()` eliminating duplicate country names, `MONTHS`, `travelStyles`, and budget bands. Verified transfer `bali` -> `/packages?destination=bali` with dropdown matched and `1 thoughtfully planned journey`.
