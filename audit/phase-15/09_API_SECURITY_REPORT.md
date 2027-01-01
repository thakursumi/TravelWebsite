# 09 — API Security & Validation Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

---

## 1. Defense Controls Across API Surface

| Control | Implementation | Verified Evidence |
| --- | --- | :---: |
| Request Body Size Cap | `express.json({ limit: '64kb' })` in [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) | `70 KB` payload → HTTP **`413`** |
| Malformed JSON Handling | Express syntax error middleware | Broken JSON → HTTP **`400`** (no stack trace leaked) |
| Schema Validation | Zod `.safeParse()` on every mutating endpoint; unknown fields stripped | Invalid payloads → HTTP **`400`** |
| Pagination Bounds | `safeLimit(raw, def, 100)` & `parseOffset()` (`>= 0`) on catalog, CRM, enquiries, customers, audit | Prevents unbounded table dumps |
| Rate Limiting | Login (`10/15m`), public submissions (`8/15m`), newsletter (`10/15m`), portal reads (`60/15m`), portal writes (`20/15m`) | Login brute-force triggered **`429`** |
| CORS Allowlist | Strict `CORS_ORIGIN` set (no wildcard `*` with credentials) | Rogue `OPTIONS` → **`403`** |
| CSRF Origin Guard | Phase 15 middleware on `/api/auth` & `/api/admin` mutating calls | Rogue `Origin` → **`403`** |
| Security Headers | Helmet CSP (synced w/ Razorpay), HSTS, `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `X-Robots-Tag: noindex, nofollow`, `no-store` on private/auth/webhook routes | All verified in [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) |
| Bot Honeypot | `website` hidden field accepted silently by Zod, rejected generically (`400`) without leaking field rules | Verified **`400`** |
| OpenAPI Exposure | `/api/docs.json` disabled when `NODE_ENV=production` | Verified **`404`** in prod |
| Structured Error Logging | `logServerError()` emits `{ level, context, requestId, message, time }`; generic client messages | Zero stack traces or DB errors leaked |
| SQL Injection Resistance | `100%` parameterized `better-sqlite3` prepared statements | Audited across all route files |
| Mass Assignment | Explicit Zod field allowlists + explicit SQL column lists on all `INSERT`/`UPDATE` | Zero `req.body` spreading into DB |

---

## 2. Negative Security Probe Results

| Probe | Expected | Actual | Result |
| --- | :---: | :---: | :---: |
| `POST /api/admin/media` path traversal `/images/../etc/passwd.jpg` | `400` | `400` | **PASS** |
| `POST /api/admin/media` HTML extension `/images/test.html` | `400` | `400` | **PASS** |
| `POST /api/admin/destinations` `image: "javascript:alert(1)"` | `400` | `400` | **PASS** |
| `PATCH /api/admin/settings/verified_social_links` `javascript:` URL | `400` | `400` | **PASS** |
| `PATCH /api/admin/settings/brand_name` `11 KB` payload | `400` | `400` | **PASS** |
| `POST /api/enquiries` `70 KB` JSON body | `413` | `413` | **PASS** |
| `POST /api/enquiries` malformed JSON | `400` | `400` | **PASS** |
| `POST /api/enquiries` honeypot `website` populated | `400` | `400` | **PASS** |
| `POST /api/admin/tasks` non-existent `assignedToUserId: 999999` | `400` | `400` | **PASS** |
| `POST /api/webhooks/{meta,resend,brevo,razorpay}` invalid sigs | `401×4` | `401/401/401/401` | **PASS** |
| `GET /api/packages/non-existent-package-slug` | `404` | `404` | **PASS** |

---

## 3. Production Scaling Notes

- Add **global IP rate limiter** at edge/CDN (Vercel WAF / Cloudflare) in front of the Express API.
- Swap `express-rate-limit` in-memory store for Redis when horizontally scaling beyond one container.
- Note on `POST /api/newsletter/unsubscribe`: consider requiring signed unsubscribe token before running bulk newsletter campaigns.
