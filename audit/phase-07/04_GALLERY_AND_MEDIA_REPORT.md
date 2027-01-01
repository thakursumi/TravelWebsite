# 04 — Gallery and Media Report

**Sources:** `pkg.heroImage`, `destinationExtras[d.id].gallery`, `pkg.gallery` (deduplicated cleanly in `useMemo`)

## 1. Gallery Composition Upgrade

Previously, package detail pages rendered only 2 photos with the second photo cycling across unrelated mood images (`boutique-hotel`, `travel-journal`, `beach-resort`). In Phase 07:

- Every package now inherits its destination's geographically accurate 3-photo gallery from `src/data/destinationExtras.ts` plus its unique deduplicated package gallery image (`4` unique photographs on *Romantic Bali Escape* and *New Zealand, Southern Light*, verified visually in hero badges `VIEW GALLERY (04)`).
- **Asymmetric mosaic** (`1.55fr 1fr`) on desktop showcases 3 frames immediately above the fold with a `+N more` overlay tile opening the fullscreen lightbox.
- **Lightbox verification (`task-634`):** Opens on click, traps Tab focus, locks body scroll, cycles via `ArrowRight` / `ArrowLeft` with updated captions, closes cleanly on `Escape`, and restores focus to the trigger button.
- **Broken images:** **`0`** across all `18/18` package detail routes.

## 2. Conceptual Media Honesty & Phase 13 Backlog

- Accommodation standard cards label companion images clearly as *illustrative hospitality mood (not a specific property)*.
- Generated editorial assets (`ubud-terraces.jpg`, `bali-morning.jpg`, `kyoto-courtyard.jpg`, `tokyo-evening.jpg`, `swiss-valley.jpg`) are never represented as specific commercial hotel photographs.
- Secondary package gallery slots still share `3` experience assets (`boutique-hotel.jpg`, `travel-journal.jpg`, `beach-resort.jpg`) as slot #4 in the mosaic/lightbox, queued for dedicated per-package photography and responsive AVIF/WebP `srcset` generation in Phase 13.
