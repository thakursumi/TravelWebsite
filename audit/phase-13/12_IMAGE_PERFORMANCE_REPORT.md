# 12 — Image Performance Report

**Phase:** 13 of 16

## 1. Key Performance Improvements Implemented

1. **Responsive `srcSet` & `sizes` globally:** Wired into shared `<Image />` ([Shared.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx)) and Homepage hero carousel `<motion.img>` ([Home.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Home.tsx)).
2. **Hero LCP prioritization:** First hero slide renders `loading="eager"` and `fetchPriority="high"` with `sizes="100vw"`; below-the-fold imagery stays `loading="lazy"` + `decoding="async"`.
3. **Explicit `width` & `height` attributes:** Emitted from `imageVariants.ts` on all `46` local JPEGs to prevent Cumulative Layout Shift (CLS).
4. **Measured transfer savings:**
   - `hero-amalfi-coast`: `660.4 kB` (desktop `1672w`) → `213.7 kB` (`1024w`, **`-67.6%`**) → `88.4 kB` (`640w`, **`-86.6%`**).
   - Entire `46`-image library: `24.75 MB` source → `9.86 MB` (`1024w`) → `4.09 MB` (`640w`).
5. **Production build unaffected:** Public CSS remained `173.38 kB` (`32.35 kB` gz), `index-DcAmIHIT.js` rose modestly by `~11 kB` (`359.24 → 370.25 kB`, `+1.35 kB` gz) to embed the `46`-image `imageVariants.ts` map cleanly with zero runtime API round-trips!

*Note:* Lighthouse lab scores are intentionally not fabricated here; real Lighthouse CI profiling belongs to Phase 15.
