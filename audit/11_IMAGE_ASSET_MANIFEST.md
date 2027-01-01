# 11 — Image & Asset Audit Manifest

**Scope:** All **33 image files** under `public/images/` (`23 MB` total in `dist/images/`) + **5 SVGs** under `public/icons/`.  
**Verified Metrics:** Pixel dimensions measured via `sips`; homepage usage & crop ratios measured via Playwright at `1440×900`; references cross-checked across `src/data/travel.ts`, `src/pages/Home.tsx`, and `src/pages/Pages.tsx`.

---

## 1. Critical Asset Defects

1. **Unused Raw PNG Originals Bloat Build by `10.8 MB`:** `public/images/hero/{amalfi-coast,bali-resort,maldives-overwater,swiss-alps}.png` are never referenced in app code yet copied verbatim into `dist/images/hero/`.
2. **Orphan / Misassigned Destination Photography:**
   - `public/images/destinations/santorini.jpg` (`824 KB`, `1600×2400` portrait) is **100% unused**! Meanwhile package `santorini-white-and-blue` is erroneously assigned `destinationId: 'italy'`, displaying **Amalfi Coast photography** and country **`Italy`** instead of Santorini, Greece!
3. **Massive Image Repetition on Homepage (Measured Live DOM):**
   - `destinations/kyoto.jpg` — **5×** on homepage (`ExploreWorld`, `FeaturedJourneys`, `JapanSpotlight`, `TravelDiary`, `JournalSection`)
   - `hero/swiss-alps.jpg` — **4×** on homepage DOM (+ Hero Slide 3 = **5 slots total**)
   - `hero/amalfi-coast.jpg` — **2×** (`HeroSlide1`, `ExploreWorld:italy`)
   - `hero/bali-resort.jpg` — **2×** (`HeroSlide2`, `ExploreWorld:bali`, + `FeaturedPkg:romantic-bali-escape` when carousel cycles = **3 slots**)
   - `hero/maldives-overwater.jpg` — **1×** initially (+ Hero Slide 4 = **2 slots**)
   - `experiences/romantic-dining.jpg` — **2×** (`TravelYourWay:Honeymoon`, `TravelDiary5`)
   - `experiences/boutique-hotel.jpg` — **2×** (`TravelYourWay:Luxury`, `Bespoke`)
   - `experiences/beach-resort.jpg` — **2×** (`TravelYourWay:Family`, `Journal:slow-travel-bali`)
   - `experiences/african-safari.jpg` — **2×** (`TravelYourWay:Wildlife`, `TravelDiary3`)
4. **All 18 Package Lightbox Galleries Self-Duplicate:** Every package sets `gallery: [destination.image, alternate, destination.image]` -> **only 2 unique images out of 3**! Moreover, `alternate` cycles blindly among just 3 generic experience images (`boutique-hotel`, `travel-journal`, `beach-resort`).
5. **Generic / Mismatched Destination Detail Galleries:** In [Pages.tsx#L25](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx#L25), almost every destination's 3-photo detail gallery shows generic `cultural-walk.jpg` (Taj Mahal silhouette!) and `travel-journal.jpg`, and Japan's gallery inexplicably displays **`/images/destinations/paris.jpg`**!
6. **Zero Responsive Variants & Modern Formats:** `0 / 31` images use `srcset`/`sizes`, `0` WebP/AVIF files exist.
7. **Portrait vs Landscape Orientation Mismatches (>1.7× crop):**
   - `destinations/italy.jpg` (`1600×2409` portrait) — used in landscape `PageHero`, `AboutVisual`, and `TravelDiary` (`849 KB`!)
   - `destinations/santorini.jpg` (`1600×2400` portrait)
   - `destinations/rajasthan.jpg` (`1600×2133` portrait)
   - `experiences/maldives-lagoon.jpg` (`1600×2000` portrait)
   - `hero/amalfi-coast.jpg` (`1672×941` wide 16:9) cropped to portrait `468×537` (`0.87`) in `ExploreWorld`!
   - `destinations/kyoto.jpg` (`1.50`) cropped to `321×122` (`2.64`) in `ExploreWorld`!
   - `destinations/ladakh.jpg` (`1.50`) cropped to `203×236` (`0.86`) in `TravelDiary`!
8. **Subject Mismatch:** `contact-1440.png` uses `experiences/romantic-dining.jpg` (dark corporate-looking restaurant booth) as the Contact page hero. `experiences/cultural-walk.jpg` (Taj Mahal) is used globally across non-Indian destinations. `destinations/ladakh.jpg` Unsplash source (`photo-1464822759023-fed622ff2c3b`) and `destinations/andaman.jpg` (`photo-1518509562904-e7ef99cdcc86`) require visual geographic verification (many generic Unsplash alpine/tropical photos misrepresent Ladakh/Andaman!).
9. **Uncertain Usage Rights / Attribution:** `IMAGE_SOURCES.md` records Unsplash/Pexels IDs and confirms the 4 hero images were AI-generated. Verify each downloaded photo's exact license compliance (no recognizable trademark/person release conflicts) and keep attribution log updated in Phase 12.

---

## 2. Complete Inventory & Replacement Manifest

| File (`public/images/...`) | Size | Dim (Ratio) | Current Usage | Issue / Status | Action (Phase 12) |
| --- | --- | --- | --- | --- | --- |
| `hero/amalfi-coast.png` | `2.65 MB` | 1672×941 (1.78) | **Unused** | Bloats `dist/` | Move outside `public/` to `/design-assets/` |
| `hero/bali-resort.png` | `2.41 MB` | 1672×941 (1.78) | **Unused** | Bloats `dist/` | Move outside `public/` |
| `hero/maldives-overwater.png` | `2.38 MB` | 1672×941 (1.78) | **Unused** | Bloats `dist/` | Move outside `public/` |
| `hero/swiss-alps.png` | `2.89 MB` | 1672×941 (1.78) | **Unused** | Bloats `dist/` | Move outside `public/` |
| `hero/amalfi-coast.jpg` | `645 KB` | 1672×941 (1.78) | Hero1 + ExploreWorld + Pkg | Repeated; >600 KB; severe crop in portrait slot | Keep for Hero1 only; transcode AVIF/WebP `640/1024/1600w`; create unique card shot |
| `hero/bali-resort.jpg` | `550 KB` | 1672×941 (1.78) | Hero2 + ExploreWorld + Pkg | Repeated; >500 KB | Keep for Hero2; transcode responsive; generate unique Ubud terrace + Uluwatu shots |
| `hero/maldives-overwater.jpg` | `536 KB` | 1672×941 (1.78) | Hero4 + Pkg + Packages Hero | Repeated; >500 KB | Keep for Hero4; transcode responsive; unique lagoon/sandbank shots for package |
| `hero/swiss-alps.jpg` | `675 KB` | 1672×941 (1.78) | Hero3 + ExploreWorld + Pkg + Cinematic + Journal | **5× homepage repeat**; >650 KB; bright snow behind nav | Keep for Hero3; darken top gradient; generate distinct Jungfrau/Lucerne/train shots |
| `destinations/andaman.jpg` | `566 KB` | 1600×1200 (1.33) | Dest + Pkg | Needs geographic check (looks generic?); >500 KB | Verify/replace with authentic Radhanagar/Havelock shot + gallery set |
| `destinations/dubai.jpg` | `334 KB` | 1600×1067 (1.50) | Dest + Pkg | Single image only | Transcode; add desert camp & Old Dubai creek shots |
| `destinations/goa.jpg` | `223 KB` | 1600×1067 (1.50) | Dest + Pkg | Single image only | Transcode; add Fontainhas heritage + South Goa cove shots |
| `destinations/italy.jpg` | `829 KB` | 1600×2409 (0.66) | Dest Hero, AboutVisual, Diary | **Portrait in landscape slots**; **829 KB**! | Generate/source landscape + portrait pair; optimize <180 KB WebP |
| `destinations/kashmir.jpg` | `144 KB` | 1600×896 (1.79) | Dest + Pkg + Journal | Good weight; reused 3× | Add Gulmarg/Pahalgam/shikara detail shots |
| `destinations/kerala.jpg` | `221 KB` | 1600×1067 (1.50) | Dest + Pkg + Dest Feature + Journal | Reused across sections | Add Munnar tea hills & Fort Kochi shots |
| `destinations/kyoto.jpg` | `429 KB` | 1600×1068 (1.50) | Dest + Pkg + Spotlight + Diary + Journal | **5× homepage repeat**; severe crop in stack | Keep for Spotlight; add unique Tokyo, Arashiyama, Fuji, machiya shots |
| `destinations/ladakh.jpg` | `429 KB` | 1600×1067 (1.50) | Dest + Pkg + Diary | Verify geographic authenticity; crop in diary | Verify/replace with authentic Pangong Tso / Leh monastery shot |
| `destinations/new-zealand.jpg` | `321 KB` | 1600×1067 (1.50) | Dest + Pkg | Single image only | Add Lake Tekapo & Milford Sound shots |
| `destinations/paris.jpg` | `374 KB` | 1600×1132 (1.41) | Dest + Pkg + **Japan gallery bug** + Journal | Wrongly injected in Japan gallery | Remove from Japan gallery; add Left Bank / Seine / café shots |
| `destinations/rajasthan.jpg` | `463 KB` | 1600×2133 (0.75) | Dest + Pkg | **Portrait** in landscape cards | Source landscape Udaipur/Jaipur palace shot + retain portrait for vertical tiles |
| `destinations/santorini.jpg` | `805 KB` | 1600×2400 (0.67) | **UNUSED** | Orphaned because Santorini mapped to `italy`! | Add `greece`/`santorini` destination; use landscape hero + optimize <180 KB |
| `destinations/singapore.jpg` | `453 KB` | 1600×1234 (1.30) | Dest + Pkg | Single image only | Add Gardens by the Bay & Tiong Bahru shots |
| `destinations/thailand.jpg` | `529 KB` | 1600×1067 (1.50) | Dest + Pkg | >500 KB; single image only | Add Andaman longtail & heritage temple shots |
| `destinations/vietnam.jpg` | `331 KB` | 1600×1067 (1.50) | Dest + Pkg | Single image only | Add Ha Long Bay & Hoi An lantern shots |
| `experiences/african-safari.jpg` | `251 KB` | 1600×1070 (1.50) | Style:Wildlife + Diary | **2× homepage repeat**; no safari destination! | Use for Wildlife only (or add Africa destination in Phase 12) |
| `experiences/alpine-adventure.jpg` | `83 KB` | 1600×1067 (1.50) | Style:Adventure | Low file size (verify sharpness on retina!) | Inspect/upgrade if soft at 2x |
| `experiences/amalfi-yacht.jpg` | `444 KB` | 1600×1067 (1.50) | Experiences PageHero | Good fit | Transcode responsive AVIF/WebP |
| `experiences/beach-resort.jpg` | `410 KB` | 1600×1600 (1.00) | Style:Family + Journal:Bali | **2× homepage repeat**; square ratio | Replace Journal Bali cover with unique Ubud slow-travel photo |
| `experiences/boutique-hotel.jpg` | `409 KB` | 1600×1067 (1.50) | Style:Luxury + Bespoke + Pkg galleries | **2× homepage repeat**; generic fallback | Unique luxury hotel shot for Bespoke section |
| `experiences/cultural-walk.jpg` | `337 KB` | 1600×1067 (1.50) | Style:Culture + About hero + Dest galleries | Taj Mahal used for **non-India destinations!** | Restrict to India/Culture only; replace global fallback |
| `experiences/luxury-couple.jpg` | `237 KB` | 1600×1067 (1.50) | Style:Wellness | OK | Check visual cohesion (cinematic warm tone) |
| `experiences/maldives-lagoon.jpg` | `705 KB` | 1600×2000 (0.80) | Diary #1 + Maldives gallery | **705 KB portrait** | Resize & transcode responsive |
| `experiences/romantic-dining.jpg` | `411 KB` | 1600×1067 (1.50) | Style:Honeymoon + Diary #5 + Contact Hero | Dark interior feels un-editorial on Contact | Replace Contact hero with sunlit coastal/concierge desk image; dedupe Diary |
| `experiences/travel-journal.jpg` | `362 KB` | 1600×1067 (1.50) | Style:Group + Journal Hero + Dest/Pkg fallbacks | Overused fallback | Deduplicate across Journal & Galleries |

### Icon Assets (`public/icons/`)
- `favicon.svg` (373 B), `logo-light.svg` (653 B), `logo-dark.svg` (653 B), `aurelia-mark.svg` (384 B), `monogram.svg` (316 B) — clean vector brand marks. **Missing:** PNG `apple-touch-icon` (180×180), `favicon.ico`, and dedicated `1200×630` social share `og-image.jpg`.

---

## 3. Production Asset Requirements (Phase 12)
- Minimum **3 unique, destination-authentic images per destination/package** (51+ unique destination shots + 8 style shots + 6 journal covers + 1 OG card = **~70 curated images**).
- Unified warm golden-hour editorial color grading matching `#10272B` / `#F4EFE6` / `#C79D68`.
- Automated build pipeline generating `AVIF` + `WebP` + fallback `JPEG` at `480w`, `800w`, `1200w`, `1600w` with `<picture>` / `srcset` / `sizes`.
- Every image carries explicit `width`/`height` (or CSS `aspect-ratio`), descriptive non-duplicate `alt` text, and verified license record in `IMAGE_SOURCES.md`.
