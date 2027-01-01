# 06 — Destination Image Manifest

**Asset Root:** `public/images/` (`38` total local files; `32` unique paths used across the `54` destination gallery slots in `src/data/destinationExtras.ts`)  
**Source Attribution:** `IMAGE_SOURCES.md` (all Unsplash/Pexels downloaded assets stored locally + generated original editorial imagery)

## 1. Primary Destination Hero / Card Imagery (18 Destinations)

| Destination | Asset Path | Dimensions | Size (bytes) | Orientation | Origin |
| --- | --- | --- | --- | --- | --- |
| Bali | `/images/hero/bali-resort.jpg` | `1672×941` | `563,096` | Landscape | Generated |
| Maldives | `/images/hero/maldives-overwater.jpg` | `1672×941` | `548,982` | Landscape | Generated |
| Japan | `/images/destinations/kyoto.jpg` | `1600×1068` | `439,739` | Landscape | Unsplash |
| Switzerland | `/images/hero/swiss-alps.jpg` | `1672×941` | `691,153` | Landscape | Generated |
| Amalfi Coast (`italy`) | `/images/hero/amalfi-coast.jpg` | `1672×941` | `660,387` | Landscape | Generated |
| France | `/images/destinations/paris.jpg` | `1600×1132` | `383,318` | Landscape | Unsplash |
| Dubai | `/images/destinations/dubai.jpg` | `1600×1067` | `341,590` | Landscape | Unsplash |
| Thailand | `/images/destinations/thailand.jpg` | `1600×1067` | `542,056` | Landscape | Unsplash |
| Vietnam | `/images/destinations/vietnam.jpg` | `1600×1067` | `338,989` | Landscape | Unsplash |
| Singapore | `/images/destinations/singapore.jpg` | `1600×1234` | `463,623` | Landscape | Unsplash |
| Kashmir | `/images/destinations/kashmir.jpg` | `1600×896` | `147,722` | Landscape | Pexels |
| Kerala | `/images/destinations/kerala.jpg` | `1600×1067` | `226,213` | Landscape | Pexels |
| Rajasthan | `/images/destinations/rajasthan.jpg` | `1600×2133` | `473,685` | Portrait | Pexels |
| Goa | `/images/destinations/goa.jpg` | `1600×1067` | `228,119` | Landscape | Pexels |
| Ladakh | `/images/destinations/ladakh.jpg` | `1600×1067` | `439,136` | Landscape | Unsplash |
| Andaman Islands | `/images/destinations/andaman.jpg` | `1600×1200` | `579,140` | Landscape | Unsplash |
| New Zealand | `/images/destinations/new-zealand.jpg` | `1600×1067` | `329,123` | Landscape | Unsplash |
| Santorini | `/images/destinations/santorini.jpg` | `1600×2400` | `824,515` | Portrait | Unsplash |

**Catalogue Hero Image:** `/images/destinations/italy.jpg` (`1600×2409`, `848,722` bytes, portrait — verified crisp framing in `destinations-catalogue-1440.png`).

## 2. Phase 04 Original Editorial Images Used in Galleries

| Asset Path | Dimensions | Size (bytes) | Used In Gallery |
| --- | --- | --- | --- |
| `/images/editorial/ubud-terraces.jpg` | `1344×756` | `473,675` | Bali (slot 2) |
| `/images/editorial/bali-morning.jpg` | `1344×756` | `420,703` | Bali (slot 3) |
| `/images/editorial/kyoto-courtyard.jpg` | `1344×756` | `454,612` | Japan (slot 2) |
| `/images/editorial/tokyo-evening.jpg` | `1344×756` | `339,906` | Japan (slot 3) |
| `/images/editorial/swiss-valley.jpg` | `1344×756` | `366,505` | Switzerland (slot 2) |

*(Conceptual generated imagery is described generically in alt text and is not represented as a verified photograph of a specific hotel or commercial property.)*

## 3. Secondary Gallery Reuse Analysis (Target for Phase 13)

Across `18 × 3 = 54` gallery slots, `32` unique local files are used. Every primary slot (slot 1) is 100% unique to its destination. Secondary slots (slots 2–3) reuse 7 mood/experience assets:

| Shared Asset | Reuse Count | Destinations | Phase 13 Action |
| --- | --- | --- | --- |
| `/images/experiences/boutique-hotel.jpg` | `9` | `france`, `dubai`, `thailand`, `vietnam`, `singapore`, `kashmir`, `kerala`, `rajasthan`, `goa` | Replace with destination-specific hospitality/architecture visuals |
| `/images/experiences/beach-resort.jpg` | `5` | `maldives`, `thailand`, `kerala`, `goa`, `andaman` | Replace with coast-specific photography |
| `/images/experiences/romantic-dining.jpg` | `4` | `france`, `dubai`, `singapore`, `santorini` | Replace with local culinary scenes |
| `/images/experiences/travel-journal.jpg` | `4` | `vietnam`, `kashmir`, `ladakh`, `new-zealand` | Replace with destination landscapes |
| `/images/experiences/alpine-adventure.jpg` | `3` | `switzerland`, `ladakh`, `new-zealand` | Replace with region-specific mountain imagery |
| `/images/experiences/maldives-lagoon.jpg` | `2` | `maldives`, `andaman` | Replace Andaman slot with Havelock reef imagery |
| `/images/experiences/amalfi-yacht.jpg` | `2` | `italy`, `santorini` | Replace Santorini slot with Aegean caldera catamaran imagery |

## 4. Unused / Oversized Assets (Scheduled Phase 13)

- **Unused PNG originals in `public/images/hero/`:** `4` files totaling `10,826,568` bytes (`~10.83 MB`: `amalfi-coast.png` 2.78 MB, `bali-resort.png` 2.53 MB, `maldives-overwater.png` 2.50 MB, `swiss-alps.png` 3.03 MB). Still copied to `dist/` at build time; move out of `public/` into an archive folder during Phase 13.
- **Portrait aspect ratios inside landscape heroes/cards:** `santorini.jpg` (`1600×2400`), `rajasthan.jpg` (`1600×2133`), `italy.jpg` (`1600×2409`), and `maldives-lagoon.jpg` (`1600×2000`). `santorini.jpg` and `italy.jpg` were visually verified cleanly cropped on `1440px`; dedicated landscape variants should be created in Phase 13 to improve responsive `object-fit` efficiency.
- **Responsive image pipeline:** AVIF/WebP + `srcset`/`sizes` generation remains scheduled for Phase 13.
- **Asset check script note:** `scripts/check-assets.ts` currently validates `26` paths referenced in `src/data/travel.ts` (all pass). Extending it to validate `src/data/destinationExtras.ts` (`32` paths) is recommended in Phase 13.
