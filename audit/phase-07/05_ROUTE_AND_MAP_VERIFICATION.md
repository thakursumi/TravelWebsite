# 05 — Route and Map Verification

**Data Module:** `src/data/packageRoutes.ts` (`packageRoutes`)

## 1. Design Decision — Honest Ordered Route vs Fake Map

No third-party map API key (Google Maps / Mapbox) is configured in this repository, and the sample itineraries do not contain verified per-hotel coordinates or road-routing segments. Rather than embedding a fake interactive map or inventing road distances/drive times, Phase 07 renders:

- An **ordered stop progression** (`01` → `N`) strictly mirroring the cities/regions named in each package's `dayWiseItinerary` and `summary`.
- Explicit role badges: `Arrival`, `Stay`, `Excursion`, `Departure`.
- Destination reference coordinates from `src/data/travel.ts` (e.g., `8° 20′ S · 115° 05′ E` for Bali).
- Clear copy noting exact drive times, rail timings, and map pins are finalized with confirmed arrangements.

## 2. Coverage Verified (`18 / 18` Packages)

| Package | Stop Count | Ordered Stops |
| --- | --- | --- |
| `romantic-bali-escape` | `4` | Denpasar Airport → Ubud Rice Terraces → South Bali Coast & Uluwatu → Denpasar Airport |
| `swiss-alpine-discovery` | `4` | Zurich → Lake Lucerne → Interlaken & Lauterbrunnen → Zurich |
| `japan-in-bloom` | `4` | Tokyo → Kyoto → Mount Fuji Region → Tokyo |
| `maldives-private-paradise` | `3` | Malé International Airport → Private Island Lagoon → Malé International Airport |
| `royal-rajasthan-retreat` | `3` | Jaipur → Jodhpur → Udaipur |
| `enchanting-kashmir` | `4` | Srinagar & Dal Lake → Gulmarg → Pahalgam → Srinagar |
| `dubai-luxe-experience` | `3` | Dubai City District → Al Fahidi & Dubai Creek → Arabian Desert |
| `kerala-slow-living` | `4` | Kochi → Munnar Highlands → Alleppey Backwaters → Kochi |
| `amalfi-by-the-sea` | `3` | Naples → Ravello & Amalfi Coast → Family Lemon Grove |
| `paris-at-your-pace` | `3` | Paris Left Bank → Seine & Museum Quarter → Local Market District |
| `thailand-island-notes` | `3` | Bangkok → Southern Island Coast → Bangkok |
| `vietnam-between-the-bays` | `3` | Hanoi → Ha Long Bay → Hoi An |
| `singapore-city-garden` | `2` | Marina Bay & Gardens → Tiong Bahru & Hawker Halls |
| `goa-slow-coast` | `2` | Fontainhas & Panaji → South Goa Coast |
| `ladakh-open-skies` | `3` | Leh Old Town → Nubra Valley → Pangong Tso |
| `andaman-blue-hour` | `3` | Port Blair → Havelock & Radhanagar Beach → Port Blair |
| `santorini-white-and-blue` | `2` | Caldera Rim Villages → Aegean Caldera & Vineyards |
| `new-zealand-southern-light` | `5` | Christchurch → Lake Tekapo & Aoraki → Queenstown → Milford Sound → Christchurch |

**Future interactive map path:** Once real supplier property coordinates and an authorized map provider key (e.g., Mapbox/Leaflet+OSM tile SLA) are provisioned, `packageRoutes` can be extended with validated `{ lat, lng }` fields and a lazy-loaded map component without changing the ordered fallback list.
