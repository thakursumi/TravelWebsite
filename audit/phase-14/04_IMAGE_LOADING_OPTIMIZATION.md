# 04 — Image Loading Optimization

**Phase:** 14 of 16

- **Responsive `srcSet` + `sizes` + `width`/`height`:** Active on `168` rendered `<img>` tags across `18` verified routes via `imageVariants.ts` + `<Image />` + `Home.tsx` hero `<motion.img>`.
- **LCP prioritization:** Only the first hero slide (`active === 0`) sets `loading="eager"` and `fetchPriority="high"`; below-the-fold cards/galleries stay `loading="lazy"` + `decoding="async"`.
- **Long-lived immutable/revalidated caching added in Phase 14:**
  - `/images/responsive/*` → `public, max-age=2592000, stale-while-revalidate=604800` (`30d`, verified live in `after-and-crossbrowser.json`).
  - `/images/*` → `public, max-age=604800, stale-while-revalidate=2592000` (`7d`, verified in both `server/src/index.ts` and `vercel.json`).
- **Eager load verification:** `eagerBroken: 0` on Chromium. (Unscrolled `loading="lazy"` below-the-fold images rightly report `naturalWidth: 0` until scrolled into viewport.)
