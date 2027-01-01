# 05 — Demo CMS Website Preview Report

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys

---

## 1. Isolated CMS-to-Preview Architecture
- **Preview Route:** `/demo-preview` ([DemoPreviewPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/DemoPreviewPage.tsx))
- **Data Endpoint:** `GET /api/demo/preview` (requires valid `aurelia_demo_session` cookie; runs strictly inside `demoStorage.run({ sessionId, db: sessionDb })`).
- **Live Sync Verified ([phase-17-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/results/phase-17-qa.json)):**
  1. Session A created & published `client-a-isle` in Demo Destinations CMS.
  2. Session A updated Homepage CMS headline to `"Client A Custom Headline"` & featured destination to `client-a-isle`.
  3. **`Session A` `/api/demo/preview`:** Immediately rendered **`21` destinations** including `client-a-isle` and `"Client A Custom Headline"`.
  4. **`Session B` `/api/demo/preview`:** Remained at **`20` destinations** with original default headline.
  5. **Production `/api/destinations/client-a-isle`:** Returned **`404 Not Found`**; public website completely unaffected.
- **Indexing Defense:** `robots.txt` disallows `/demo-preview`; HTTP response sends `X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store`; React injects `<meta name="robots" content="noindex, nofollow">`. Zero demo URLs appear in `sitemap.xml`.
- **Visual Artifact:** [p17-demo-preview-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/screenshots/p17-demo-preview-1440.png) *(re-captured after `.demo-bar-btn` contrast fix; verified razor-sharp).*
