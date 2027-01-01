# Aurelia Journeys

An original premium travel agency demonstration brand: **Beyond destinations. Into extraordinary.** The application combines a responsive editorial travel site with working destination and package discovery, a bespoke trip planner, local wishlist, journal and SQLite-backed enquiry capture.

## Run locally

Requirements: Node.js 20 or later and npm.

```sh
npm install
npm run dev
```

Vite serves the website at `http://localhost:5174`; Express serves the API on `http://localhost:3001`. The Vite development server proxies `/api` requests to Express. The first successful API start creates `server/data/aurelia.sqlite` automatically.

Production build and local preview:

```sh
npm run build
npm run preview
```

The production Express process can serve the built `dist` directory and the API from one origin:

```sh
NODE_ENV=production npm start
```

Set `PORT`, `DB_PATH` and `SITE_URL` in the deployment environment. `DB_PATH` must point to a persistent writable volume; back up the SQLite file and its WAL files together. `SITE_URL` is used to create canonical sitemap URLs. `VITE_API_BASE` can be set when the browser API is hosted separately; in that setup, set `CORS_ORIGIN` to the exact frontend origin (or a comma-separated allowlist). No paid external service is required. Google Fonts are loaded remotely; system serif and sans-serif fallbacks are defined if the font host is unavailable.

## Project map

```text
src/
  components/     Header, footer, reusable travel cards, enquiry form and shared UI
  data/travel.ts  Typed destinations, styles, package itineraries and journal content
  lib/api.ts      Configurable browser API client
  pages/          Homepage and destination, journey, planner, experience and journal routes
  styles.css      Design tokens, editorial component styling and responsive layouts
server/src/
  database/       SQLite schema and enquiry persistence repository (replaceable adapter)
  validation/     Zod request schemas
  index.ts        Health, enquiry and itinerary request endpoints
public/
  icons/          Aurelia SVG logo variants, monogram and favicon
  images/         Generated hero photography and locally stored destination imagery
```

## Routes and functionality

- `/` — cinematic hero carousel, journey finder, destination editorial, package collection, travel styles, seasonal collection, bespoke planning, journal and enquiry callout.
- `/destinations` and `/destinations/:slug` — search, India/international, region and style filters; destination details, seasonal notes, experiences, gallery, related journeys and save controls.
- `/packages` and `/packages/:slug` — query-string-backed destination, region, domestic/international, style, indicative budget, duration, month, text search and sorting filters; day-by-day accordion itinerary, inclusions, FAQ, gallery lightbox and enquiry form.
- `/plan-your-trip` — eight-step planner with edit/back controls, local draft persistence, review screen and structured SQLite submission.
- `/experiences` — eight style collections with working package filtering.
- `/about`, `/journal`, `/journal/:slug`, `/contact`, `/privacy` and a custom not-found route.
- Wishlist items are stored in browser local storage and available from the navigation drawer. Global search covers destinations, packages, styles and journal articles.
- `GET /api/health`, `POST /api/enquiries`, `POST /api/itinerary-requests`. Public submissions are Zod-validated, rate-limited, consent-checked and protected by a honeypot field. The API has no public endpoint for reading submitted leads.

All package prices are illustrative INR demo content. They are disclosed as sample estimates and do not represent live inventory, availability or booking. Enquiries are not confirmed reservations.

## Content and contact configuration

Edit `src/data/travel.ts` to change destinations, travel categories, packages, sample price ranges, itineraries, FAQs and journal articles. Package gallery references, slugs and destination IDs should be updated together. The sample brand has no verified address, telephone number, office, awards or customer statistics. Replace demonstration copy and the privacy notice before public commercial use.

## Image provenance

The four homepage hero photographs — Amalfi Coast, Bali, Swiss Alps and Maldives — were generated as original photorealistic images with the built-in image-generation tool and saved locally under `public/images/hero/` as JPEGs. Their high-quality PNG originals are also retained alongside them. Prompts requested destination-authentic travel photography without text, logos or watermarks.

The broader destination and experience library was downloaded as local JPEG files from Unsplash and Pexels under their free image licenses. Source IDs and links are recorded in [IMAGE_SOURCES.md](./IMAGE_SOURCES.md). Images are bundled locally and the site does not rely on those CDN URLs at runtime. Review each crop and replace any image that is not an appropriate match for a production destination page.

## Checks

```sh
npm run typecheck
npm run lint
npm run test
npm run check:assets
npm run test:e2e
npm run build
```

The browser smoke test uses Playwright and saves desktop, mobile and detail screenshots to `/tmp` for visual review.

The database is local demo storage. A production deployment should add authenticated lead review, backups, retention controls, a production privacy policy, domain-specific `SITE_URL`, real contact/consent configuration, and operational monitoring. Availability and live quotations are intentionally not represented.
