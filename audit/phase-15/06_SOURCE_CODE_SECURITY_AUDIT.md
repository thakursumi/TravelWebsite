# 06 — Source Code Security Audit

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys  
**Scope:** Authorized inspection of `src/`, `server/src/`, `scripts/`, `index.html`, `vercel.json`, `.env.example`, and Git tracking/history. *(Zero competitor infrastructure tested.)*

---

## 1. Static Sink, Secret & Git History Scans

| Scan Category | Command / Scope | Result |
| --- | --- | :---: |
| DOM/JS Dangerous Sinks | `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval(`, `new Function`, `child_process`, `execSync`, `sql.raw` across `src/` & `server/src/` | **`0` matches** |
| Live Credential Patterns | `rzp_live_`, `re_`, `xkeysib-`, `EAAG`, `AKIA`, PEM private keys across `src/`, `server/`, `scripts/`, `index.html`, `vercel.json` | **`0` matches** |
| Git-Tracked Sensitive Files | `.env*`, `*.sqlite*`, `*.pem`, `*.key`, `id_rsa`, `credentials`, `secret` | **`0` matches** (`server/data/aurelia.sqlite*` untracked in Phase 02) |
| Git History (`-S` scan) | `rzp_live_`, `BEGIN PRIVATE KEY`, `xkeysib-`, `AKIA` | Only `AKIA` matched — verified false positive strictly inside tracked `node_modules/` (`es-module-lexer`, `playwright-core`, `tsx`, `vite`) |
| SQL Construction | Manual audit of `server/src/**/*.ts` | **100% parameterized statements** (`?` bindings); zero string-interpolated user SQL values |
| Template XSS | `emailTemplates.ts` + React JSX default escaping | **PASS** (all HTML variables escaped; zero raw HTML injection) |

---

## 2. Vulnerabilities Identified & Remediated in Phase 15

| ID | Risk Area | Severity | Finding & Fix | Verified? |
| --- | --- | :---: | --- | :---: |
| `SEC-P15-01` | CSRF Defense-in-Depth | **P1** | Mutating `/api/auth` & `/api/admin` routes relied solely on `SameSite=Lax` cookies. Added `csrfOriginGuard` in [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) rejecting cross-origin `POST`/`PATCH`/`DELETE`/`PUT` when `Origin` host ≠ request `Host` and not in `CORS_ORIGIN`. | **Yes** (`403` on rogue Origin) |
| `SEC-P15-02` | `javascript:` / `data:` URLs | **P1** | Admin CMS destination/package/journal image fields & `verified_social_links` accepted arbitrary URL strings. Added `safeImageUrl` & `https://` allowlist in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts). | **Yes** (`400` rejected) |
| `SEC-P15-03` | Media Path Allowlist | **P2** | `mediaMetaSchema.storageKey` only checked `startsWith('/images/') && !includes('..')`. Tightened to anchored regex allowing only `.jpg/.jpeg/.png/.webp/.avif` without `\` or `%`. | **Yes** (`400` on `../` and `.html`) |
| `SEC-P15-04` | Session Revocation on Disable | **P2** | Disabling a staff user blocked API access via `u.status !== 'active'` check, but left active `sessions` rows unrevoked. Now immediately sets `revoked_at` on all active user sessions in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts). | **Yes** (`401` immediately) |
| `SEC-P15-05` | Logout Cookie Flag Parity | **P3** | `POST /api/auth/logout` cleared cookie without `; Secure` in prod. Matched login cookie flags in [auth.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/auth.ts). | **Yes** (`; Secure` present) |
| `SEC-P15-06` | Quotation / Booking State Tampering | **P1** | Accepted quotes could still be revised/declined; cancelled bookings allowed reopen, offline pay & order creation; `publish` overwrote terminal enquiry statuses. Added strict `409` state guards in [revenue.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/revenue.ts) & [portal.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/portal.ts). | **Yes** (`409` on every probe) |
| `SEC-P15-07` | WhatsApp Phone Tail Matching | **P2** | Short/malformed inbound phone numbers could produce `LIKE '%'` wildcard match in [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts). Added `phoneTail.length >= 7` guard. | **Yes** (code + `STOP` test PASS) |
| `SEC-P15-08` | Settings Payload Unbounded Size | **P2** | `PATCH /api/admin/settings/:key` accepted arbitrary JSON values up to 64 KB. Added `10 KB` serialized cap in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts). | **Yes** (`400` on `11 KB`) |
| `SEC-P15-09` | Portal Rate Limiting & Webhook Cache | **P2** | `/api/portal/*` lacked rate limiting; `/api/webhooks` lacked `no-store`; `/api/health` lacked `X-Robots-Tag: noindex, nofollow`. All three hardened. | **Yes** |

---

## 3. Residual Risk Items (Tracked Outside Scope)

1. **`node_modules/` & `dist/` tracked in Git** (`ISS-004` partial): Requires owner-approved history/index cleanup commit (`git rm -r --cached node_modules dist`).
2. **No password reset / MFA flow yet:** Staff password changes require direct admin provisioning (`create-admin.ts` or DB reset); add expiring reset tokens + optional TOTP MFA before scaling staff headcount.
3. **Express OpenAPI spec hidden in production (`404`)**: Verified `/api/docs.json` returns `404` when `NODE_ENV=production`.
4. **No SSRF vector present**: All outbound `fetch()` URLs target hardcoded official hosts (`api.resend.com`, `api.brevo.com`, `graph.facebook.com`, `api.razorpay.com`).
