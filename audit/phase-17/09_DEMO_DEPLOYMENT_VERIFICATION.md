# 09 — Demo Deployment Verification

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys

- **Live Public Demo URL (intended):** `https://travel-website-roan-seven.vercel.app/demo-login`
- **Current Live Status:** **NOT DEPLOYED YET** *(Vercel project still serves stale Phase 01 commit `b687de1f`; Railway/Render backend API not deployed yet; `vercel`/`railway`/`render` CLIs absent in workspace).*
- **Local Production Verification:** **PASS** — `npm run lint`, `npm run typecheck`, `npm run test` (`38/38`), `npm run check:assets`, `npm run build` (`2.69s`), and isolated Express prod server QA (`23/23` checks, `TMP_CLEAN`).
- **Hosting Config Updated:**
  - [vercel.json](file:///Users/sumitthakur/Documents/TravelWebsite/vercel.json): Added `X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store` for `/demo-login`, `/demo-admin`, `/demo-admin/(.*)`, and `/demo-preview`.
  - [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts): Mounted `/api/demo` (`noStore`, `noIndex`, `csrfOriginGuard`), prod SPA fallback headers on all demo paths, and `stopDemoCleanup()` on graceful shutdown.
  - [scripts/generate-sitemap.ts](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/generate-sitemap.ts): Disallowed `/demo-login`, `/demo-admin`, `/demo-preview` in `robots.txt`; confirmed `0` demo URLs in `sitemap.xml`.
- **Recommended Env Vars on Backend Host:** Optional `DEMO_DATA_DIR=/tmp/aurelia-demo-sessions` (ephemeral is fine for disposable demos!) and `DEMO_MAX_SESSIONS=40`.
