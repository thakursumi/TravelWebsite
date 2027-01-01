# 10 — Package SEO Report

**Helper:** `useSEO()` in `src/components/Shared.tsx`  
**Sitemap:** `public/sitemap.xml` (`51` URLs, including all `18` `/packages/:slug` routes)

## 1. Per-Package Runtime SEO (`18 / 18` Verified in `phase-07-qa.json`)

Every `/packages/:slug` route dynamically injects and cleans up on unmount:
- **Unique `<title>`:** `{Package Title} | Aurelia Journeys`
- **Unique `<meta name="description">`:** `pkg.summary`
- **Canonical URL:** `<origin>/packages/{slug}`
- **Open Graph & Twitter Card:** `og:title`, `og:description`, `og:type=website`, `og:url`, **`og:image`**, `twitter:card=summary_large_image`, `twitter:title`, `twitter:description`, **`twitter:image`** (absolute URL to `pkg.heroImage`).
- **3 JSON-LD Schema blocks (`data-aurelia-ld="true"`):**
  1. `TouristTrip` (name, description, image, URL, `touristType`, `itinerary` `ItemList` matching all `N` days)
  2. `BreadcrumbList` (`Home › Journeys › {Title}`)
  3. `FAQPage` (package-specific + core sample-pricing FAQs matching visible accordion content)

## 2. Schema Integrity & Anti-Spam Discipline

- Zero fabricated `AggregateRating`, `Review`, `Offer` confirmed availability, or fake price-guarantee markup.
- Clean semantic heading hierarchy (one `<h1>` per page) and descriptive `alt` text on mosaic frames and highlights.
- Strong bidirectional internal linking: package ↔ destination guide ↔ style-filtered `/packages` ↔ 3 related journeys ↔ `/plan-your-trip`.

## 3. Known Limitation (Scheduled Phase 15)

`useSEO()` runs client-side after React hydration. Search engines executing JS read all metadata and JSON-LD cleanly, whereas non-JS social link scrapers (WhatsApp, LinkedIn, Slack, X) inspect static `dist/index.html` until build-time prerendering / edge meta injection is implemented in Phase 15.
