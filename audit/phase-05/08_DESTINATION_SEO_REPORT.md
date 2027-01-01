# 08 — Destination SEO Report

**Helper:** `useSEO(title, description, { image?, jsonLd? })` in `src/components/Shared.tsx`  
**Sitemap:** `public/sitemap.xml` (`51` URLs, generated via `scripts/generate-sitemap.ts` on every build)

## 1. Runtime Metadata Implemented in Phase 05

| Route | `<title>` | Canonical | `og:image` / `twitter:image` | JSON-LD Schemas (`data-aurelia-ld="true"`) |
| --- | --- | --- | --- | --- |
| `/destinations` | `Explore destinations \| Aurelia Journeys` | `<origin>/destinations` | `<origin>/images/destinations/italy.jpg` | `CollectionPage` (`1` block) |
| `/destinations/:slug` (all `18`) | `{Name} journeys \| Aurelia Journeys` | `<origin>/destinations/:slug` | `<origin>{d.image}` | `TouristDestination`, `BreadcrumbList`, `FAQPage` (`3` blocks) |

Verified on **18 / 18** destination routes in `audit/phase-05/results/phase-05-qa.json`:
- `jsonLdCount: 3` on every destination
- Absolute `og:image` and `twitter:image` pointing to the destination's local hero asset
- Prior `<script data-aurelia-ld="true">` nodes removed on route change and unmount to prevent stale duplicate schema across SPA transitions

## 2. Sitemap Coverage

`public/sitemap.xml` contains **`51` `<url>` entries** using canonical origin `https://travel-website-roan-seven.vercel.app`:

- `9` core routes (`/`, `/destinations`, `/packages`, `/experiences`, `/plan-your-trip`, `/about`, `/journal`, `/contact`, `/privacy`)
- **`18` destination routes** (`/destinations/bali` … `/destinations/santorini`)
- `18` package routes
- `6` journal routes

## 3. On-Page Semantics & Internal Linking

- One semantic `<h1>` per page (`Somewhere to begin.` on `/destinations`; `{Name}.` on `/destinations/:slug`).
- Breadcrumb navigation (`Home › Destinations › {Name}`) rendered visually and mirrored in `BreadcrumbList` JSON-LD.
- Meaningful `alt` text using `formatLocation(d.name, d.country)` and descriptive gallery captions without repeating country names (`Japan`, `Maldives`, `France`, etc.).
- Strong internal link graph connecting destinations ↔ seasonal `/packages` queries ↔ style-scoped `/packages` queries ↔ related destinations (3 per page) ↔ `/plan-your-trip`.
- Zero fabricated `AggregateRating`, `Review`, price-guarantee, or award schema properties.

## 4. Known Limitation (Scheduled Phase 15)

Because Aurelia Journeys is currently a **client-side rendered (CSR) React SPA**, `useSEO()` executes after JavaScript hydration:
- Search engines that execute JS (Googlebot) read all titles, descriptions, `og:image`, and JSON-LD accurately.
- **Non-JS social link scrapers** (WhatsApp, LinkedIn, X/Twitter, Slack) inspect raw `dist/index.html` and will NOT see route-specific `og:image` or JSON-LD until **build-time prerendering / SSR or edge meta injection** is implemented in Phase 15.
- Note also that the live Vercel deployment (`https://travel-website-roan-seven.vercel.app/`) does not yet have Phase 02's `vercel.json` deployed (no `vercel` CLI in this environment).
