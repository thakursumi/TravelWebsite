# 11 — Before & After Visual Comparison

**Phase:** 13 of 16

| Metric / Area | Before Phase 13 | After Phase 13 | Delta |
| --- | :---: | :---: | :---: |
| Unused hero PNG bloat (`public/images/hero/*.png`) | `10.83 MB` (`4` files) | **`0 B`** | **`-10.83 MB` removed** |
| Original bespoke editorial photographs | `5` (Phase 04) | **`18`** (`+13` new) | **`+260%`** |
| Destinations reusing `boutique-hotel.jpg` in Slot 2 | `11` destinations | **`0` in Slot 2** | Eliminated cross-destination stock repetition |
| Responsive `srcSet` / `sizes` / `width` / `height` on images | `0` elements | **`168` rendered `<img>` tags** | Prevents CLS & right-sizes mobile images |
| Mobile `390px` hero image transfer (`amalfi-coast`) | `660,387 B` (`1672w`) | **`88,443 B` (`640w`)** | **`-86.6%` bytes saved** |
| Default `og:image` / `twitter:image` (`index.html`) | Missing | **`/images/social/aurelia-og-default.jpg` (`1200×630`)** | Verified `HTTP 200` |
| Admin Media Library seeded records | `18` | **`44`** | **`+26` assets** w/ `Conceptual` provenance |
