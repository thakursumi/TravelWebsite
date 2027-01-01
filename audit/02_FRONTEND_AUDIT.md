# 02 — Frontend Audit

**Scope:** Every route, layout component, interactive element, typography token, color token, visual composition, accessibility signal, and live Vercel behavior across `src/pages/Home.tsx`, `src/pages/Pages.tsx`, `src/components/Shared.tsx`, `src/components/EnquiryForm.tsx`, and `src/styles.css`.  
**Sources:** Full code inspection, live Chrome DevTools browser audit of `https://travel-website-roan-seven.vercel.app/` (incl. Lighthouse Desktop & Mobile snapshot audits), Playwright local production verification, WCAG contrast math ([wcag-contrast-audit.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/results/wcag-contrast-audit.json)), and 21 screenshots in `audit/screenshots/`.

---

## 1. Real Lighthouse Snapshot Scores (Live Vercel Site)

Collected directly by the browser subagent via Chrome DevTools MCP Lighthouse snapshot audits on `https://travel-website-roan-seven.vercel.app/`:

| Category | Desktop (`1440px`) | Mobile (`375×812`) | Key Findings |
| --- | --- | --- | --- |
| Accessibility | **`96`** | **`96`** | **`59` failing `color-contrast` nodes (desktop) / `68` (mobile)**; **`5` `label-content-name-mismatch` nodes** |
| Best Practices | **`100`** | **`100`** | Clean baseline |
| SEO | **`100`** *(basic CSR checks only)* | **`100`** *(basic CSR checks only)* | Misses OG image, canonical, JSON-LD, prerendering, and non-`/` routes 404 on Vercel! |
| Agentic Browsing | **`100`** | **`100`** | Clean semantic link/button baselines |
| Performance | *Not emitted in snapshot mode* | *Not emitted in snapshot mode* | See [06_PERFORMANCE_AUDIT.md](file:///Users/sumitthakur/Documents/TravelWebsite/audit/06_PERFORMANCE_AUDIT.md) for measured LCP/CLS/transfer size |

---

## 2. Verification of All 15 Previously Observed Issues

| # | Prior Observation | Current Status | Evidence |
| --- | --- | --- | --- |
| 1 | Direct load of `/plan-your-trip` returned Vercel 404 | **CONFIRMED** | Live HTTP `404: NOT_FOUND` (`bom1::czttg-1798788243586-760718b80888`) + `GET /favicon.ico 404`; no `vercel.json` |
| 2 | Direct load of `/privacy` returned Vercel 404 | **CONFIRMED (worse: in-app click too!)** | Live HTTP `404: NOT_FOUND` (`bom1::zwllt-1798788808073-013e4197535e`); footer uses `<a href="/privacy">` instead of `<Link>` ([Shared.tsx#L90](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx#L90)) |
| 3 | Homepage generates `destination=Bali` vs `destination=bali` | **CONFIRMED** | [Home.tsx#L27](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Home.tsx#L27) emits `d.name` (`Bali`); [Pages.tsx#L30](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx#L30) `<select>` uses `d.id` (`bali`) -> dropdown stuck on `"All destinations"` |
| 4 | Trip planner permits past travel dates | **CONFIRMED** | `2020-12` accepted live & `2020-01` accepted locally + HTTP `201` on API; zero `min` attr or Zod validation |
| 5 | Homepage says 16 destinations while catalog has 17 | **CONFIRMED** | [Home.tsx#L33](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Home.tsx#L33) hardcodes `"16 DESTINATIONS · ENDLESS WAYS TO SEE THEM"` while `destinations.length === 17` (and grid renders 4 cards) |
| 6 | Instagram & Pinterest links point to generic homepages | **CONFIRMED** | `https://www.instagram.com/` (`"ig"`) and `https://www.pinterest.com/` (`"p"`) ([Shared.tsx#L90](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx#L90)) |
| 7 | Enquiry saving described as local demonstration | **CONFIRMED** | Footer newsletter truly saves to `localStorage` only; Homepage `Bespoke`, `EnquiryForm`, `PlannerPage`, `ContactPage`, `AboutPage`, `PrivacyPage` display demo notices (and `PrivacyPage` falsely claims SQLite is excluded from git) |
| 8 | Destination travel style links lose destination context | **CONFIRMED** | [Pages.tsx#L25](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx#L25) links `/packages?style=Honeymoon` without `destination=`; live click showed 9 global journeys |
| 9 | Homepage repeats several image assets | **CONFIRMED** | Live DOM: `kyoto.jpg` **5×**, `swiss-alps.jpg` **4×** (+Hero slide 3), `bali-resort.jpg` **2×** (+Hero), `amalfi-coast.jpg`, `maldives-overwater.jpg`, `boutique-hotel.jpg`, `beach-resort.jpg`, `romantic-dining.jpg`, `african-safari.jpg` **2×** each |
| 10 | Inspected images lack responsive `srcset` | **CONFIRMED** | `0 / 31` homepage `<img>` tags have `srcset` or `sizes` |
| 11 | Structured data not detected | **CONFIRMED** | `0` `application/ld+json` blocks across raw HTML & all 12 hydrated routes |
| 12 | Open Graph image metadata not detected | **CONFIRMED** | `og:image` and `twitter:image` missing on raw HTML & all 12 hydrated routes |
| 13 | Some hero text has low visual contrast | **CONFIRMED (severe CSS bug!)** | `.hero-content > div > p` fails to match `<motion.p>` direct child -> hero subtitle inherits `#72746E` (`2.87:1` over dark photo!) on **all 4 slides**! Top nav also loses contrast on Slide 2 (Bali palms) & Slide 3 (Swiss snow) |
| 14 | Duplicated country names in labels | **CONFIRMED** | `8` destinations render `"Maldives, Maldives"`, `"Japan, Japan"`, `"Switzerland, Switzerland"`, `"France, France"`, `"Thailand, Thailand"`, `"Vietnam, Vietnam"`, `"Singapore, Singapore"`, `"New Zealand, New Zealand"` |
| 15 | Singular/plural result counts incorrect | **CONFIRMED** | Live: `"1 thoughtfully planned journeys"` and `"1 places to explore"` |

---

## 3. Page-by-Page Frontend Audit

| Page / Component | Key Working Strengths | Confirmed Visual, UX & Accessibility Defects |
| --- | --- | --- |
| **Navbar / Header** | Clean frosted scroll transition, focus-trapped mobile menu, wishlist count badge | White nav links lose contrast over bright Bali palms (Slide 2) & Swiss snow (Slide 3); no top dark scrim; no mega-menu; `10px` desktop link font |
| **Homepage Hero Carousel** | Stunning original golden-hour photography, Next/Prev controls | **P0/P1:** Subtitle `#72746E` unreadable (`2.87:1`) & crowds `"EXPLORE JOURNEYS"`; long mount opacity delay hides headline/CTAs ~1s on mobile/tablet; `01 / 04` & `SCROLL TO DISCOVER` low contrast; **`320px` collision** between `.hero-location` & `.hero-controls` + bottom button clip; `2×2` Journey Finder `TRAVEL STYLE` indented right relative to `WHERE TO?` |
| **ExploreWorld Bento Grid** | Editorial serif title, refined hover zoom | **P1:** Broken `1440px` CSS Grid leaves a **large empty beige hole** in row 1 col 3 (`.editorial-stack` missing `grid-column: 2 / 4`); `02 Bali` / `03 Japan` squashed vertically (`kyoto.jpg` `2.64` ratio crop); hovering `04 Switzerland` overlaps arrow circle onto `"04"`; hardcoded `"16 DESTINATIONS"` |
| **FeaturedJourneys** | Balanced 4-card grid, clean wishlist heart | `4` `label-content-name-mismatch` Lighthouse failures (image links contain badge text); repeats Hero/Explore images; `7–8px` card micro-labels; `santorini-white-and-blue` wrong data on `/packages` |
| **TravelYourWay (Style Grid)** | Deep ocean section contrast looks luxurious | **Arrow icon overlaps final letters** of `"Honeymoon & romance"` (`"ce"`) & `"Adventure expeditions"` (`"ns"`); `6–9px` tile text |
| **CinematicFeature / Bespoke / Difference / Winter / Diary / Journal** | Strong editorial cadence & palette | `swiss-alps.jpg` & `kyoto.jpg` heavily repeated; **Japan Spotlight** `line-height: 0.75` causes `J`/`p` descenders to collide with `"Where tradition"`; `TravelDiary` crops landscape photos (`1.50`) into vertical tiles (`0.86`); `Bespoke` displays local-demo copy; Diary tiles link generically to `/journal` |
| **DestinationsPage (`/destinations`)** | All 17 cards render cleanly, filters work | Filters use `useState` only (lost on refresh/back); `"1 places to explore"`; `kerala.jpg` repeated 2×; `8` duplicate country names in alt/labels |
| **DestinationDetailPage (`/destinations/:slug`)** | Immersive hero, facts, local tip, related packages | Travel style links lose `?destination=`; gallery shows **Taj Mahal (`cultural-walk.jpg`) for non-India places like Bali** & **`paris.jpg` for Japan**; `PLAN A TRIP` sends `?destination=Bali` ignored by Planner; no breadcrumbs |
| **PackagesPage (`/packages`)** | URL-synced multi-filter, sort, mobile drawer | `Bali` vs `bali` casing desync; `"1 thoughtfully planned journeys"`; `FilterControls` inline component remounts on every render; duplicate search input a11y label `"Search journeys Search journeys"`; `Santorini` wrongly listed under `ITALY` (`amalfi-coast.jpg`) |
| **PackageDetailPage (`/packages/:slug`)** | Sticky enquiry card, itinerary & FAQ accordions, lightbox | Every gallery duplicates photo 1 & 3 (`2/3` unique); lightbox hardcodes `%3`, lacks Left/Right keys & focus trap; `"Maldives, Maldives"` label; `7–9px` inclusions/specs text |
| **PlannerPage (`/plan-your-trip`)** | Clean 8-step structure, draft persistence across reload | Ignores `?destination=`; accepts past dates (`2020-12`); step 4 omits `Wellness`/`Wildlife`/`Group` (6 of 9/8 moods); step 6 skips phone regex; step 7 `"privacy note"` unlinked; step 8 missing `Edit` on `YOUR NOTES` & `CONTACT`; `"Just because"` maps to `"No special occasion"`; sidebar resets to Step 01 on revisit; fixed header overlaps `CONTINUE` on scroll; 17-dest submit fails `400`; mobile hides step jumper; white checkmarks low contrast over bright thumbnails |
| **ExperiencesPage (`/experiences`)** | 8 collections filter cleanly | Reuses same style images; lacks destination cross-filtering |
| **AboutPage / JournalPage / ArticlePage** | Strong editorial writing & article TOC sidebar | Demo brand disclosures; article sidebar hidden on mobile (no collapsible mobile TOC); no breadcrumbs; `Article` schema missing |
| **ContactPage (`/contact`) & EnquiryForm** | Zod + RHF inline errors, honeypot, confirmation state | Contact hero uses dim restaurant booth (`romantic-dining.jpg`); hardcoded element IDs (`enquiry-name`, etc.) break if 2 forms mount; no `min` date check; no verified phone/address/WhatsApp |
| **PrivacyPage (`/privacy`)** | Clean reading column | Demo text; **falsely states** SQLite is excluded from version control |
| **Footer** | Balanced 4-column layout | Generic social URLs (`ig` triggers Lighthouse `label-content-name-mismatch`); `<a href="/privacy">` causes Vercel 404; newsletter is `localStorage`-only; `7–8px` micro-copy |
| **Search Overlay** | Fast multi-entity lookup, `ESC` close, focus trap | Substring title-only match (misses country/region/highlights); no Up/Down keyboard selection |
| **Wishlist Drawer** | Smooth slide-over, scroll lock, focus trap | Two buttons share identical accessible name `"Close saved journeys"` (scrim + X); `localStorage`-only |
| **404 Page (`NotFoundPage`)** | Branded friendly copy | Unreachable on Vercel direct loads (generic Vercel `404: NOT_FOUND` displays instead!) |

---

## 4. Typography & WCAG Contrast Summary

Computed ratios saved in [wcag-contrast-audit.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/results/wcag-contrast-audit.json):
- **4 severe failures (<3.0:1, fails even AA-Large):** `#a3a39b` placeholder on white (`2.54:1`), `#a48662` on `#eae5dc` (`2.72:1`), `#a18463` on `#ece7dd` (`2.84:1`), **`#72746E` hero subtitle over `#1E3136` (`2.87:1`)**, `#888982` on `#ece7dd` (`2.87:1`).
- **16 additional failures (<4.5:1 normal text):** Including `--muted` `#72746E` on `#F4EFE6` (`4.13:1`), `.eyebrow` `#8B7153` (`4.00:1`), `#9b805f` (`3.25:1`), `#8c795e` (`3.66:1`), `#85827a` (`3.35:1`), `#88857e` (`3.22:1`), `#8e8d86` (`3.33:1`).
- **Micro-typography:** `120` desktop text nodes `<11px` (smallest `7px`); mobile Lighthouse reports text down to **`6px` (`4.5pt`)**. Form inputs at `9–10px` trigger iOS Safari auto-zoom.

---

## 5. UI/UX Improvement Direction (Preserving Aurelia's Luxury Identity)
1. **Fix Immediate Visual Bugs:** Hero subtitle selector, top nav gradient scrim, `editorial-grid` col-3 span, `Travel your way` arrow padding, Japan spotlight `line-height`, `320px` hero flex stack, Journey Finder 2×2 padding.
2. **Elevate Readability Without Losing Editorial Airiness:** Minimum `11–12px` uppercase tracked labels, `14–16px` body copy, `16px` mobile inputs, darkened bronze/olive/slate tokens meeting `≥4.5:1` AA.
3. **Upgrade Interaction Craft (Zero Bloat):** Radix/shadcn accessible primitives for Select/Dialog/Sheet/DatePicker/Command Search + existing `framer-motion` subtle scroll/transition choreography.
