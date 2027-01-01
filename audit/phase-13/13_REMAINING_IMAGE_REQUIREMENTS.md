# 13 — Remaining Image Requirements & External Blockers

**Phase:** 13 of 16

## 1. Remaining Generation Gaps (Blocked by Image-Generator Quota Reset)

Image-generation tool returned `HTTP 429 RESOURCE_EXHAUSTED` (quota resets ~5h later) right after producing **`13` new Phase 13 assets**. Per policy, retries were stopped cleanly. Remaining optional bespoke slots:

1. **Santorini Gallery Slot 2 (`santorini-caldera-sunset.jpg`):** Currently retains `experiences/amalfi-yacht.jpg` (Italian boat mood). Regenerate whitewashed Oia caldera terraces at golden sunset once quota resets.
2. **Slot 3 destination-specific photos:** Replacing shared `experiences/romantic-dining.jpg`, `beach-resort.jpg`, `alpine-adventure.jpg`, and `travel-journal.jpg` in Slot 3 across individual destinations.
3. **Per-package unique images & real partner hotel photography:** Obtain verified licensed photography directly from contracted hotels/DMCs before presenting specific named accommodations.
4. **Dedicated `1200×630` per-route OG images:** Currently all non-detail routes fall back to the new global `/images/social/aurelia-og-default.jpg` (`1200×630`); detail pages dynamically emit their destination/package hero image via `useSEO()`.

## 2. Optional Future Infrastructure Enhancements

- **AVIF / WebP transcoding:** Install `cwebp`/`sharp` in CI or enable edge image optimization (Cloudflare Images / Vercel Image Optimization) since macOS `sips` lacks WebP write support.
- **Persistent cloud media uploads:** Connect S3 / Cloudflare R2 / Cloudinary signed uploads inside `/admin/media` so staff can upload new photography directly from the browser.
- **Embedded PDF photos:** Optional JPEG XObject embedding in `revenuePdf.ts` for quotation PDF covers.
