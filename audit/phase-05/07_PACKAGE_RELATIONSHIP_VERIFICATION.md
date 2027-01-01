# 07 — Package Relationship Verification

**Verification Source:** `src/data/travel.ts`, `src/data/travel.test.ts`, `audit/phase-05/results/phase-05-qa.json`

## 1. Summary

- Every destination (`18/18`) has **exact canonical ID matching** via `packages.filter(p => p.destinationId === d.id)` (never case-sensitive display-name matching).
- Every package (`18/18`) maps to exactly one valid destination (`1:1` current seed ratio).
- All displayed prices are clearly labeled illustrative INR starting estimates (`samplePricing: true`).
- `DestinationCard` (`showMeta`) dynamically computes both journey count and minimum INR price from `packages`.
- `DestinationDetailPage` includes a defensive `.dest-empty-packages` fallback state with a direct `/plan-your-trip?destination=<id>` CTA in case future destinations lack seeded packages.

## 2. Complete Destination ↔ Package Matrix (18 / 18)

| Destination ID | Slug | Linked Package Slug | Package Title | Duration | From (INR) | Category | Styles |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `bali` | `bali` | `romantic-bali-escape` | Romantic Bali Escape | 6D / 5N | ₹1,28,000 | Honeymoon | Honeymoon, Luxury |
| `maldives` | `maldives` | `maldives-private-paradise` | Maldives Private Paradise | 5D / 4N | ₹2,25,000 | Honeymoon | Honeymoon, Luxury, Wellness |
| `japan` | `japan` | `japan-in-bloom` | Japan in Bloom | 9D / 8N | ₹2,68,000 | Culture | Culture, Family, Group |
| `switzerland` | `switzerland` | `swiss-alpine-discovery` | Swiss Alpine Discovery | 8D / 7N | ₹2,45,000 | Adventure | Adventure, Family, Luxury |
| `italy` | `italy` | `amalfi-by-the-sea` | Amalfi by the Sea | 7D / 6N | ₹2,85,000 | Honeymoon | Honeymoon, Luxury, Culture |
| `france` | `france` | `paris-at-your-pace` | Paris at Your Pace | 5D / 4N | ₹1,79,000 | Culture | Culture, Honeymoon |
| `dubai` | `dubai` | `dubai-luxe-experience` | Dubai Luxe Experience | 5D / 4N | ₹1,42,000 | Luxury | Luxury, Family |
| `thailand` | `thailand` | `thailand-island-notes` | Thailand Island Notes | 7D / 6N | ₹1,08,000 | Adventure | Adventure, Family, Honeymoon |
| `vietnam` | `vietnam` | `vietnam-between-the-bays` | Vietnam Between the Bays | 8D / 7N | ₹1,39,000 | Group | Group, Culture, Adventure |
| `singapore` | `singapore` | `singapore-city-garden` | Singapore, City & Garden | 4D / 3N | ₹79,500 | Family | Family, Culture, Luxury |
| `kashmir` | `kashmir` | `enchanting-kashmir` | Enchanting Kashmir | 7D / 6N | ₹98,500 | Family | Family, Honeymoon, Adventure |
| `kerala` | `kerala` | `kerala-slow-living` | Kerala Slow Living | 7D / 6N | ₹88,500 | Wellness | Wellness, Family, Culture |
| `rajasthan` | `rajasthan` | `royal-rajasthan-retreat` | Royal Rajasthan Retreat | 8D / 7N | ₹1,19,000 | Culture | Culture, Luxury, Family |
| `goa` | `goa` | `goa-slow-coast` | Goa, Slow Coast | 5D / 4N | ₹62,000 | Wellness | Wellness, Honeymoon, Family |
| `ladakh` | `ladakh` | `ladakh-open-skies` | Ladakh, Open Skies | 8D / 7N | ₹1,32,000 | Adventure | Adventure, Culture, Group |
| `andaman` | `andaman` | `andaman-blue-hour` | Andaman Blue Hour | 6D / 5N | ₹97,000 | Honeymoon | Honeymoon, Adventure, Wellness |
| `new-zealand` | `new-zealand` | `new-zealand-southern-light` | New Zealand, Southern Light | 10D / 9N | ₹3,25,000 | Adventure | Adventure, Family, Group |
| `santorini` | `santorini` | `santorini-white-and-blue` | Santorini, White & Blue | 6D / 5N | ₹2,38,000 | Honeymoon | Honeymoon, Luxury |

## 3. Style-Link Observation

On destination detail pages, style pills link via `safeStyleHref(style, d.id)` (e.g., `/packages?destination=bali&style=Wellness`). Note that a destination may advertise a style (e.g., `bali` lists `Wellness`, `Culture` alongside `Honeymoon`, `Luxury`) while its single seeded sample package tags a subset (`Honeymoon`, `Luxury`). Filtering `/packages?destination=bali&style=Wellness` properly preserves the destination context and displays the honest empty-state recovery action on the packages page until additional packages per destination are added (Phase 06 / DB seeding).

## 4. Planner Preselection Verification

Every destination hero and bottom CTA generates `/plan-your-trip?destination=<id>` (`18/18` verified in `phase-05-qa.json`). Phase 02 planner prefill reads `?destination=`, normalizes against canonical destination IDs, avoids duplicates, and allows users to edit the selection.
