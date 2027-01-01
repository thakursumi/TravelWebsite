# 22 — Updated Master Issue Register (Post-Phase 15)

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys  
**Reference baseline:** [audit/12_COMPLETE_ISSUE_REGISTER.md](file:///Users/sumitthakur/Documents/TravelWebsite/audit/12_COMPLETE_ISSUE_REGISTER.md) (`44` original issues `ISS-001`–`ISS-044`) + Phase 15 discoveries (`SEC-P15-01`–`SEC-P15-09`).

---

## 1. Original Phase 01 Issues — Updated Status Summary

| Status | Issues |
| --- | --- |
| **RESOLVED & VERIFIED (Local / Code)** | `ISS-002`, `ISS-005`, `ISS-006`, `ISS-007`, `ISS-008`, `ISS-009`, `ISS-010`, `ISS-011`, `ISS-012`, `ISS-013`, `ISS-014` *(lab)*, `ISS-016`, `ISS-017`, `ISS-018` *(CSR caveat)*, `ISS-019`, `ISS-020` *(17/18 dests)*, `ISS-021` *(JPEG `srcSet`; WebP/AVIF pending)*, `ISS-022`, `ISS-024`, `ISS-025`, `ISS-026` *(neutral until verified)*, `ISS-027`, `ISS-028`, `ISS-029`, `ISS-030`, `ISS-031`, `ISS-032`, `ISS-033`, `ISS-034`, `ISS-035`, `ISS-036`, `ISS-038`, `ISS-039`, `ISS-040`, `ISS-041`, `ISS-043`, `ISS-044` |
| **FIXED IN CODE — DEPLOYMENT PENDING** | `ISS-001` (`vercel.json` SPA rewrite + security/noindex headers; awaiting Vercel deploy) |
| **PARTIAL / OWNER ACTION REQUIRED** | `ISS-004` (`.gitignore` added & SQLite untracked; `node_modules/` & `dist/` remain tracked pending owner cleanup commit) · `ISS-020`/`ISS-022` (Santorini Slot 2 awaits image-gen quota reset) · `ISS-023` (monitor portrait crops on mobile/desktop) · `ISS-037` (demo disclaimers remain until owner supplies real entity/address/GSTIN/policies) · `ISS-042` (minor `devDependencies` move) |
| **OPEN / BLOCKED (EXTERNAL / MAJOR UPGRADE)** | **`ISS-003`** (P0: Express + SQLite backend not yet hosted alongside Vercel frontend; public pages read static seed) · **`ISS-015`** (P1: `npm audit` `20` advisories — `3` runtime require major upgrades `zod@4`, `react-router-dom@7`) |

---

## 2. Phase 15 Newly Identified & Resolved Issues (`9 / 9` Resolved!)

| ID | Sev | Module | Root Cause | Affected Files | Implemented Fix | Verification |
| --- | :---: | --- | --- | --- | --- | :---: |
| `SEC-P15-01` | **P1** | Auth / Admin API | Missing `Origin` CSRF check on cookie-auth mutations | [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) | Added `csrfOriginGuard` allowing only same-host or `CORS_ORIGIN` | **PASS** (`403` on rogue Origin) |
| `SEC-P15-02` | **P1** | CMS / Settings | Image & social URL fields allowed `javascript:` / `data:` | [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts) | Added `safeImageUrl` & `https://` allowlist | **PASS** (`400` rejected) |
| `SEC-P15-06` | **P1** | Quotations / Bookings | Accepted quotes mutable; cancelled bookings accepted orders/payments/reopen | [revenue.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/revenue.ts), [portal.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/portal.ts) | Added strict `409` state-transition guards + preserved terminal enquiry status on publish | **PASS** (`409` on every probe) |
| `SEO-P15-01` | **P2** | Crawlability / Indexing | `robots.txt` open; missing `X-Robots-Tag: noindex, nofollow` & `<meta name="robots">` on `/admin`, `/q/*`, `/api/*`, `404` | [generate-sitemap.ts](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/generate-sitemap.ts), [vercel.json](file:///Users/sumitthakur/Documents/TravelWebsite/vercel.json), [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts), [AdminApp.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminApp.tsx), [QuotationPortalPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/QuotationPortalPage.tsx), [Pages.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx) | Full `robots.txt` + HTTP header + meta tag defense; moved `noIndex` above `/api/health` | **PASS** (`51/51` + `3/3`) |
| `SEO-P15-02` | **P2** | Static Fallback / Schema | `index.html` lacked `og:url`/`og:site_name`/`twitter:*`/static JSON-LD; `ArticlePage` lacked `Article` schema | [index.html](file:///Users/sumitthakur/Documents/TravelWebsite/index.html), [Pages.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx) | Added static `WebSite`+`Organization` + `Article`+`BreadcrumbList` JSON-LD (zero fabricated claims) | **PASS** |
| `SEC-P15-03` | **P2** | Media Validation | Loose `storageKey` check | [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts) | Strict anchored image extension regex | **PASS** (`400` on `../` & `.html`) |
| `SEC-P15-04` | **P2** | Staff Sessions | Disabled user left active DB session rows unrevoked | [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts) | Immediate `UPDATE sessions SET revoked_at = ?` on disable | **PASS** (`401` immediately) |
| `SEC-P15-07` | **P2** | Webhooks / Tasks | Short WhatsApp `phoneTail` wildcard match; invalid task assignee threw FK `500` | [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts), [crm.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/crm.ts) | Added `phoneTail.length >= 7` & active staff validation (`400`) | **PASS** |
| `SEC-P15-08/09/05` | **P2/P3** | Portal / Settings / Auth | Missing portal rate limits, webhook `no-store`, `10 KB` setting cap, logout `; Secure` flag | [portal.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/portal.ts), [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts), [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts), [auth.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/auth.ts) | Added all 4 hardening measures | **PASS** |
