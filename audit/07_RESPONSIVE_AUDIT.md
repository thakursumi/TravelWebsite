# 07 — Responsive & Mobile UX Audit

**Method:** Automated headless Playwright matrix testing **all 11 required viewports** (`320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920, 2560`) across 5 core routes (`/`, `/destinations`, `/packages`, `/packages/romantic-bali-escape`, `/plan-your-trip`) — **55 viewport×route combinations**.  
**Machine-readable results:** [responsive-matrix.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/results/responsive-matrix.json)  
**Screenshots inspected:** `audit/screenshots/home-320.png`, `home-390.png`, `home-768.png`, `home-1440-hero-slide1..4.png`, `home-1440-full.png`, `home-2560.png`, `packages-390.png`, `planner-390.png`, `package-detail-1440.png`, `destination-bali-1440.png`, `contact-1440.png`, `privacy-1440.png`.

---

## 1. Viewport Matrix Summary (55 Checks)

| Viewport (px) | Horizontal Overflow (5 routes) | Header Overflow | Hero Element Collision | Small Interactive Targets (<44px h, <120px w) on `/`, `/dest`, `/pkg`, `/pkg/:slug`, `/plan` |
| --- | --- | --- | --- | --- |
| **320 × 812** | **0 / 5** | 0 / 5 | **YES (`/` — CONFIRMED!)** | 24 / 24 / 45 / 19 / 7 |
| **360 × 812** | 0 / 5 | 0 / 5 | No | 24 / 24 / 45 / 19 / 7 |
| **375 × 812** | 0 / 5 | 0 / 5 | No | 24 / 24 / 45 / 19 / 7 |
| **390 × 812** | 0 / 5 | 0 / 5 | No | 24 / 24 / 45 / 19 / 7 |
| **414 × 812** | 0 / 5 | 0 / 5 | No | 24 / 24 / 45 / 19 / 7 |
| **768 × 1024** | 0 / 5 | 0 / 5 | No | 23 / 24 / 45 / 18 / 15 |
| **1024 × 900** | 0 / 5 | 0 / 5 | No | 27 / 28 / 50 / 22 / 19 |
| **1280 × 900** | 0 / 5 | 0 / 5 | No | 27 / 28 / 50 / 22 / 19 |
| **1440 × 900** | 0 / 5 | 0 / 5 | No | 27 / 28 / 50 / 22 / 19 |
| **1920 × 900** | 0 / 5 | 0 / 5 | No | 27 / 28 / 50 / 22 / 19 |
| **2560 × 900** | 0 / 5 | 0 / 5 | No | 27 / 28 / 50 / 22 / 19 |

> **Positive baseline:** Zero horizontal overflow (`scrollWidth <= innerWidth`) across **all 55** viewport×route checks!

---

## 2. Confirmed Visual & Responsive Defects (Screenshot-Verified)

### 2.1 `320px` Hero Collision & Clipping (`audit/screenshots/home-320.png`) — **P1**
1. **Overlap:** `.hero-location` (`NOW DISCOVERING Amalfi Coast`) collides horizontally with `.hero-controls` (`← 01 / 04 →`). Both are `position: absolute` at `bottom: 203px` / `216px` without flex wrapping or stacking.
2. **Bottom Clip:** Inside `.home-hero` (`overflow: hidden; height: 100svh; max-height: 1050px`), on `320×812` and `390×812`, the `FIND MY JOURNEY` button sits right against/clipped by the bottom fold (`home-320.png` visibly clips the bottom border of the CTA button!).
3. **Typography:** At `320px`, `hero-location`, coordinates, and `journey-finder` labels drop to `6–7px`.

### 2.2 Above-the-Fold Hero Reveal Delay on Mobile & Tablet (`home-320.png`, `home-390.png`, `home-768.png`) — **P1**
- Headline `"The world is yours to discover."` renders mid-fade/dim, and subtitle + CTA buttons (`EXPLORE JOURNEYS`, `PLAN MY ESCAPE`) are **not yet visible** after 300ms post-DOMContentLoaded because `Home.tsx` delays `motion.h1` (`0.2s + 0.7s`), `motion.p` (`0.32s + 0.65s`), and `hero-ctas` (`0.42s + 0.55s`).

### 2.3 Micro-Typography Below Readable Floor Across Breakpoints — **P1**
- Desktop `1440px` homepage has **120 text nodes smaller than 11px** (smallest: **`7px`**!).
- At `≤600px` ([styles.css](file:///Users/sumitthakur/Documents/TravelWebsite/src/styles.css)), font sizes drop even further:
  - **`6px`:** `.destination-place`, `.style-tile > div small`, `.style-foot > span`, `.cinematic-coordinate`, `.page-hero-index`, `.detail-hero-meta`, `.gallery-hint`, `.planner-review > div > span`, `.experience-tile > div > small`, `.destination-facts small`.
  - **`7px`:** `.intro-number`, `.journey-finder label span`, `.winter-place small`, `.footer-bottom`, `.package-anchor-nav a`, `.destination-choice span`, `.form-field > label`.
  - **`8px`:** `.hero-text-link`, `.section-heading-row > .text-link`, `.pricing-note`, `.style-tile p`, `.pillar p`, `.included-grid p`, `.travel-info strong`, `.planner-controls .button`.
- WCAG/mobile readability best practice recommends `≥12px` for UI labels/captions (`≥14–16px` for body text and inputs — note `<16px` inputs on iOS Safari trigger auto-zoom!). **All form inputs use `9–10px` on mobile, triggering iOS Safari zoom-on-focus!**

### 2.4 Touch Target Sizes (< 44×44 px WCAG 2.5.5 / 2.5.8) — **P2**
- `24` undersized interactive targets on `/` (mobile), `45` on `/packages`, `19` on `/packages/romantic-bali-escape`, `24` on `/destinations`:
  - `.hero-controls button`: `31×31px` on mobile (`36×36px` desktop)
  - `.save-button`: `36×36px`
  - `.social-links a`: `24×24px` on mobile (`27×27px` desktop)
  - `.package-foot > a`: `32×32px`
  - `.header-icon`: ~`30–34px`
  - `.destination-arrow` / `.style-arrow`: `23–26px`
  - `.package-anchor-nav a`: tiny inline links

### 2.5 Image Aspect-Ratio Cropping (`severeCropImgs` > 1.7× distortion) — **P2**
Measured at `1440×900` on `/`:
| Image | Natural | Rendered | Ratio Shift | Visual Impact |
| --- | --- | --- | --- | --- |
| `hero/amalfi-coast.jpg` (ExploreWorld featured) | `1672×941` (`1.78`) | `468×537` (`0.87`) | **2.05×** | Cuts >50% of coastline width |
| `destinations/kyoto.jpg` (ExploreWorld stack) | `1600×1068` (`1.50`) | `321×122` (`2.64`) | **1.76×** | Extreme horizontal letterbox crop |
| `destinations/kyoto.jpg` (TravelDiary #2) | `1600×1068` (`1.50`) | `203×236` (`0.86`) | **1.74×** | Narrow vertical slice |
| `destinations/ladakh.jpg` (TravelDiary #6) | `1600×1067` (`1.50`) | `203×236` (`0.86`) | **1.74×** | Heavy side cropping |

### 2.6 Ultrawide (`1920px` & `2560px`) Notes (`home-2560.png`) — **P3**
- `.site-header .nav-inner` caps at `1510px`, centering nicely.
- `.hero-content` sits at `left: 10.5vw` (slightly left of the centered `.journey-finder` on 2560px), creating subtle horizontal alignment drift on ultrawide monitors. Aligning `.hero-content` and `.hero-location`/`.hero-controls` to the same `max-width: 1280–1510px` inner container fixes this cleanly.
- Package cards on `2560px` span full `87vw` width (~2,230 px), making 4-column cards overly wide; capping section content container at `max-width: 1440–1520px; margin: 0 auto` will keep editorial proportions crisp on 1920/2560px monitors.

### 2.7 Mobile Navigation & Sticky Elements
- `mobile-nav` opens fullscreen with body scroll lock (`overflow: hidden`) and focus trap.
- `package-anchor-nav` scrolls horizontally on mobile (`overflow: auto; white-space: nowrap`), sticky at `top: 63px` below `64px` scrolled header (`1px` seam).
- `planner-progress` sidebar hides entirely on `≤600px`, showing only `STEP 01 OF 08 | Where?` — mobile users cannot jump back to previous steps via the progress list (must click `Previous` repeatedly).
- `packages-390.png`: `.package-results-top` gets cut close to bottom of initial scroll; `Filter journeys` accordion opens cleanly.
- `planner-390.png`: 3-column destination thumbnails at `86px` tall have thin white checkmarks barely visible over bright skies (Bali/Maldives/Dubai/Thailand/Vietnam).

### 2.8 Live Vercel Visual Defects Added from Browser Subagent Audit
- **`1440px` Broken Destination Bento Grid (`home-1440-full.png`):** Row 1 column 3 renders a large empty beige hole next to squashed `02 Bali` / `03 Japan` cards because `.editorial-stack` omits `grid-column: 2 / 4`.
- **Overlapping Arrows & Index (`1440px` / `375px`):** Hovering `04 Switzerland` overlays the arrow circle over `"04"`; `"Travel your way."` circular arrow overlaps final letters of `"Honeymoon & romance"` (`"ce"`) and `"Adventure expeditions"` (`"ns"`).
- **Japan Spotlight Descender Collision (`1440px`):** `line-height: 0.75` pushes giant `"Japan"` descenders (`J`, `p`) directly over `"Where tradition"`.
- **2×2 Journey Finder Indentation (`768px` / `375px`):** `label:first-child { padding-left: 0 }` shifts row 2 column 1 (`TRAVEL STYLE`) right relative to `WHERE TO?`.
- **Live Lighthouse Mobile (`375×812`):** Flags **`68` `color-contrast` failures**, micro-text down to **`6px` (`4.5pt`)**, and `5` `label-content-name-mismatch` failures (Accessibility `96`).

---

## 3. Unverified / Manual Device Checks Needed
- Real iOS Safari dynamic toolbar (`100svh` vs `100dvh`), pinch/input auto-zoom verification (`font-size < 16px` inputs), and real Android Chrome keyboard overlap on modals/planner.
- Live-device hardware testing for touch latency, notch/safe-area insets (`env(safe-area-inset-*)`).
