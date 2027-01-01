# 08 — SEO & Content Audit

**Data Sources:** Raw HTML fetch (`curl`-equivalent `fetch(ORIGIN)` against local prod build), Playwright DOM metadata snapshot across 12 routes ([performance-seo-audit.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/results/performance-seo-audit.json)), [index.html](file:///Users/sumitthakur/Documents/TravelWebsite/index.html), [public/robots.txt](file:///Users/sumitthakur/Documents/TravelWebsite/public/robots.txt), [public/sitemap.xml](file:///Users/sumitthakur/Documents/TravelWebsite/public/sitemap.xml), [scripts/generate-sitemap.ts](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/generate-sitemap.ts), and `src/components/Shared.tsx`.

---

## 1. Raw HTML vs Client-Hydrated Metadata (Crawlability Gap)

| Signal | Raw HTML (`index.html`, non-JS crawlers / social bots) | After JS Hydration (`useSEO`) | Status |
| --- | --- | --- | --- |
| `<title>` | Static homepage title only | Route-specific `<title>` | PARTIAL (social/non-JS bots see homepage title on all URLs) |
| `<meta name="description">` | Static homepage description only | Route-specific description | PARTIAL |
| `<link rel="canonical">` | **MISSING** | Dynamic `window.location.origin + pathname` (no fixed canonical domain!) | **FAIL (P1)** |
| `og:title` / `og:description` / `og:type` | **MISSING** | Injected client-side (ignored by WhatsApp/Twitter/Slack/LinkedIn unfurlers!) | **FAIL (P1)** |
| `og:image` / `og:url` | **MISSING** | **MISSING** even after JS hydration (`null` on all 12 routes!) | **FAIL (P1)** |
| `twitter:card` / `twitter:image` | **MISSING** | `twitter:card` injected client-side; **`twitter:image` MISSING on all 12 routes!** | **FAIL (P1)** |
| `application/ld+json` (Structured Data) | **MISSING** | **`0` JSON-LD blocks on all 12 routes!** | **FAIL (P1)** |
| `<h1>` in raw HTML | **MISSING** (empty `<div id="root"></div>`) | `1` `<h1>` per route after hydration | PARTIAL (CSR-only SPA) |

---

## 2. Sitemap, Robots.txt & Direct Route Crawlability

1. **Wrong Origin Hardcoded in Committed `robots.txt` & `sitemap.xml` (P1):**
   - [public/robots.txt](file:///Users/sumitthakur/Documents/TravelWebsite/public/robots.txt): `Sitemap: http://localhost:5173/sitemap.xml`
   - [public/sitemap.xml](file:///Users/sumitthakur/Documents/TravelWebsite/public/sitemap.xml): all 50 `<loc>` entries use `http://localhost:5173/...`!
   - Meanwhile [scripts/generate-sitemap.ts#L4](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/generate-sitemap.ts#L4) defaults `SITE_URL` to `http://localhost:5174` (inconsistent with committed files — Vercel built without setting `SITE_URL`!).
   - Missing `<lastmod>`, `<changefreq>`, `<priority>` tags, and missing `santorini` destination URL (once fixed).
2. **Direct Route Loading / SPA Fallback (P0 on Vercel — CONFIRMED LIVE):**
   - No `vercel.json` exists in repo -> live Vercel returns **`404: NOT_FOUND`** on `/plan-your-trip`, `/privacy`, `/destinations`, `/packages`, `/experiences`, `/about`, `/journal`, `/contact`, and `/does-not-exist-404-test`! (`/plan-your-trip` 404 also triggered `GET /favicon.ico 404`.)
3. **Plain `<a href="/privacy">` in Footer (P1):**
   - [Shared.tsx#L90](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx#L90) uses `<a href="/privacy">` instead of React Router `<Link to="/privacy">`, triggering a full document reload (which directly exposes the Vercel 404 error when clicked!).

---

## 3. Heading Hierarchy, Alt Text & Content Quality

- **Heading hierarchy (Homepage):** `1 × H1`, `12 × H2`, `20 × H3`, `0 × H4` — clean single-H1 structure across **all 12** audited routes!
- **Alt text issues:**
  - `0` images missing the `alt` attribute altogether.
  - `8` homepage `<img>` tags in `TravelYourWay` (`style-tile`) have `alt=""` (acceptable as decorative since `<h3>` names the link, though keeping `alt=""` deliberate is fine).
  - **Duplicate country names in `alt` & UI labels (P2):** `8` destinations (`Maldives`, `Japan`, `Switzerland`, `France`, `Thailand`, `Vietnam`, `Singapore`, `New Zealand`) render `"Maldives, Maldives"`, `"Japan, Japan"`, etc. in `alt`, homepage `WHERE TO?` dropdown, and `PackageDetailPage` location label!
  - **Inaccurate package alt/location label (P1):** `santorini-white-and-blue` is mapped to `destinationId: 'italy'` -> renders `Italy` / `Amalfi Coast` photography & SEO metadata for a Greek island!
- **Breadcrumbs:** **Missing** on `/destinations/:slug`, `/packages/:slug`, `/journal/:slug` (only a `← All ...` back-link exists). Missing `BreadcrumbList` schema.
- **Singular/plural grammar defects (P3):**
  - `1 places to explore` ([Pages.tsx#L19](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx#L19))
  - `1 thoughtfully planned journeys` ([Pages.tsx#L31](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx#L31))
- **Count mismatch defect (P2):**
  - Homepage `ExploreWorld` caption hardcodes `"16 DESTINATIONS · ENDLESS WAYS TO SEE THEM"` ([Home.tsx#L33](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Home.tsx#L33)) while catalog has **17** destinations (and homepage only displays 4 cards in the bento grid!).
- **Generic social links (P2):**
  - Footer links point to `https://www.instagram.com/` and `https://www.pinterest.com/` instead of Aurelia brand profiles ([Shared.tsx#L90](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx#L90)).
- **Demonstration notices & placeholder brand copy (Expected in Demo — Replace Before Commercial Launch):**
  - Footer: `"Original demonstration brand · Indicative prices only"` and `"This demo stores your request on this device."`
  - Homepage `Bespoke`: `"A real request is saved locally for this demonstration."`
  - `EnquiryForm` & `PlannerPage`: `"This is a demonstration form/request..."`
  - `ContactPage`: `"Aurelia Journeys is a demonstration brand. No verified business address or support number is presented."`
  - `AboutPage`: `"Aurelia Journeys is an original demonstration brand..."`
  - `PrivacyPage`: Demo notice **falsely claims** `"The database file is excluded from version control."` (it IS committed to git!).
  - **No fake testimonials, awards, certifications, addresses, or statistics were found** (good ethical hygiene — keep it that way until real verified data is supplied!).

---

## 4. Recommended Structured Data & SEO Architecture (Phase 14)

- Add `vercel.json` SPA rewrites + build-time **prerendering (`vite-ssg` or static route HTML generation)** for all public routes so raw HTML serves accurate `<title>`, `<meta name="description">`, `og:*`, `twitter:*`, canonical URL, and JSON-LD to crawlers and social share unfurlers.
- Create branded `1200×630` default `og-image.jpg` + destination/package/article-specific `og:image` & `twitter:image`.
- Implement JSON-LD schemas:
  - Homepage: `Organization` / `TravelAgency` + `WebSite` (`SearchAction`)
  - `/destinations/:slug`: `TouristDestination` + `BreadcrumbList`
  - `/packages/:slug`: `TouristTrip` + `Product`/`Offer` (only mark `Offer` with accurate price/availability disclaimer!) + `FAQPage` + `BreadcrumbList`
  - `/journal/:slug`: `Article` + `BreadcrumbList`
- Set `SITE_URL` in CI/Vercel build env and add dynamic `robots.txt` + `sitemap.xml` generated from published CMS records (excluding `/admin`).
- Add `noindex, nofollow` on `/admin/*`, filtered query permutations, and `NotFoundPage` (plus verify real HTTP 404 for unknown routes if using SSR/edge middleware).
