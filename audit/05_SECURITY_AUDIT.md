# 05 — Security Audit

**Scope:** Non-destructive authorized security review of source code, local Express API runtime, dependency graph (`npm audit`), git tracking hygiene, headers, validation, and data handling.  
**Rules Observed:** No secret values printed, no destructive probing against live Vercel infrastructure, no unauthorized record access.

---

## 1. Executive Summary

No hardcoded API keys, private tokens, or `.env` files were found in the repository (`server/data/aurelia.sqlite` contains 0 customer rows). However, **significant security hardening gaps and dependency vulnerabilities** must be resolved before accepting real customer PII or deploying an admin panel.

| Category | Status | Key Risk |
| --- | --- | --- |
| Secrets / exposed credentials | PASS (none present) | Verify no `.env` is accidentally committed once `.gitignore` is added |
| Git tracking / PII hygiene | **FAIL (P0/P1)** | No `.gitignore`; `server/data/aurelia.sqlite*` (and WAL/SHM) committed to git! Once real leads arrive, future commits risk leaking customer PII |
| Dependency vulnerabilities | **FAIL (P1)** | `npm audit`: **20 vulnerabilities** (4 critical, 3 high, 13 moderate) — details below |
| Security headers (Express) | **PARTIAL (P2)** | Helmet active (`nosniff`, `SAMEORIGIN`, `HSTS`, `no-referrer`, `COOP`, `X-Powered-By` hidden), **but `contentSecurityPolicy: false` and missing `Permissions-Policy`** |
| Rate limiting | **PARTIAL (P2)** | `express-rate-limit` (8 / 15 min) works, **but `trust proxy` unset** (shared bucket across all clients behind proxy) and in-memory store resets on restart |
| Error handling & info leakage | **PARTIAL (P2)** | Oversized payload & malformed JSON return `500`; honeypot leaks exact field name `website`; response leaks autoincrement `id` |
| Input validation | **PARTIAL (P1)** | Zod strong on basics + prepared statements block SQLi; **missing past-date check, max-16 vs 17 mismatch, weak phone regex on Planner step 6** |
| XSS / injection | PASS (with caveat) | React auto-escapes; zero `dangerouslySetInnerHTML`/`innerHTML`/`eval`; `<script>` payload safely stored as text. Future admin panel must enforce strict escaping & CSP |
| CORS | PASS | Strict allowlist (`process.env.CORS_ORIGIN`), disallowed OPTIONS returns `403` without ACAO header |
| CSRF | LOW RISK (current) | No cookie-based auth exists yet; **must add CSRF / SameSite cookies when admin auth is introduced** |
| Auth / AuthZ / Sessions / Cookies | N/A (Missing) | Zero authentication or admin routes exist — **do not expose any `/api/admin` or lead read endpoints until full RBAC + HttpOnly secure sessions are implemented** |
| File uploads | N/A (Missing) | No upload endpoints exist |
| Personal data retention | **MISSING (P2)** | Privacy page is demonstration-only; no retention TTL, deletion workflow, encryption at rest, or audit log |
| External links (`target="_blank"`) | PASS | Both footer social links include `rel="noreferrer"` (implies `noopener`) |
| `Math.random()` reference IDs | **LOW/MED (P2)** | Predictable, non-cryptographic reference numbers (`AJ-YYMMDD-XXXXX`); switch to `crypto.randomBytes()` |

---

## 2. Detailed Dependency Vulnerability Findings (`npm audit`)

Full machine-readable output: [npm-audit-summary.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/results/npm-audit-summary.json)

| Package | Severity | Direct? | Scope | Notable Advisories | Fix Path |
| --- | --- | --- | --- | --- | --- |
| `vite` | **CRITICAL** | Yes | Build/Dev | Path traversal in `.map` handling (`GHSA-4w7w-66w2-5vf9`); `launch-editor` Windows advisories | Major upgrade (`vite@8.x` or latest patched 6.x/7.x) |
| `vitest` | **CRITICAL** | Yes | Test/Dev | Arbitrary file read/exec via Vitest UI server (`GHSA-5xrq-8626-4rwp`); `@vitest/mocker` path traversal | Major upgrade (`vitest@4.x`) |
| `tinypool` | **CRITICAL** | No (vitest) | Test/Dev | Prototype pollution gadget to RCE (`GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr`) | Fixed via `vitest` upgrade |
| `cross-spawn` | **CRITICAL** | No | Dev/Build | Windows command/argument injection (`GHSA-ghv9-86vm-4v8m`, `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f`) | `npm audit fix` |
| `zod` | **HIGH** | Yes | **Production runtime (API + UI)** | Memory exhaustion validating oversized constrained collections (`GHSA-mrhx-c7xc-m3w5`) | Upgrade (`zod@4.x` with schema migration) or verify patched release |
| `react-router` / `react-router-dom` | **HIGH** / MOD | Yes | **Production runtime (UI)** | Open redirect via backslash/tab (`GHSA-wrjc-x8rr-h8h6`, `GHSA-7m2v-44vx-v55w`); SSR constructor injection (`GHSA-337j-9hxr-rhxg`) | Major upgrade (`react-router-dom@7.x`) or sanitize redirects |
| `js-yaml` | **HIGH** | No | Dev/Build | Uncontrolled resource consumption (`GHSA-2xrw-5p2q-h55j`) | `npm audit fix` |
| `esbuild` | MODERATE | No (vite) | Dev | Cross-origin dev server read (`GHSA-67mh-4wv8-2f99`) | Fixed via `vite` upgrade |
| `minimatch`, `semver`, `postcss-selector-parser`, `@typescript-eslint/*`, `typescript-eslint`, `@vitest/mocker`, `vite-node` | MODERATE | Mixed | Dev/Test | ReDoS / quadratic CPU / globparts DoS | `npm audit fix` / major upgrades |

> Note: Production-runtime exposure is primarily `zod` (mitigated partially by 32 KB body cap + Zod `.max()` bounds, though still high severity) and `react-router-dom` (low practical impact in pure CSR with no dynamic external redirect targets, still upgrade before production). Critical advisories affect dev/build/test tooling.

---

## 3. Empirical Security Header Snapshot (Express Prod Mode)

Measured against `GET /api/health` on isolated Express server (`NODE_ENV=production`):
- `X-Powered-By`: **HIDDEN** (good)
- `X-Content-Type-Options`: `nosniff` (good)
- `X-Frame-Options`: `SAMEORIGIN` (good)
- `Strict-Transport-Security`: `max-age=31536000; includeSubDomains` (good)
- `Referrer-Policy`: `no-referrer` (good; note `strict-origin-when-cross-origin` is friendlier for analytics if desired)
- `Cross-Origin-Opener-Policy`: `same-origin` (good)
- `Content-Security-Policy`: **MISSING** (`contentSecurityPolicy: false` in [server/src/index.ts#L12](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts#L12))
- `Permissions-Policy`: **MISSING**

---

## 4. Prioritized Security Remediation

1. **Immediate (Phase 02):** Add strict `.gitignore` (`.env*`, `node_modules/`, `dist/`, `server/data/*.sqlite*`, `coverage/`); untrack `server/data/aurelia.sqlite*`, `node_modules/`, and `dist/` via `git rm --cached` (without deleting local files).
2. **Hardening (Phase 03–04):**
   - Enable restrictive CSP in Helmet (allow `'self'`, Google Fonts `fonts.googleapis.com`/`fonts.gstatic.com`, explicit image origins) + `Permissions-Policy`.
   - Fix Express error middleware to return `400` on `SyntaxError` (bad JSON) and `413` on `entity.too.large`.
   - Replace honeypot Zod rejection with silent HTTP 200/400 generic response without exposing field name `website`.
   - Switch `createReference()` to `crypto.randomBytes(6).toString('base64url')` (or CSPRNG alphabet) with collision retry; stop returning internal autoincrement `id`.
   - Add `TRUST_PROXY` env configuration and Redis/DB-backed rate limiting for multi-instance prod.
   - Add server-side `travelDate` validation (must be current month or future, reasonable upper bound e.g., +3 years) and raise itinerary `destinations` max limit or align with catalogue length.
   - Plan dependency upgrades (`react-router-dom`, `zod`, `vite`, `vitest`, `eslint` ecosystem) with regression testing.
3. **Before Admin / Auth (Phase 09+):** Use Argon2id/scrypt password hashing, HttpOnly + Secure + SameSite=Lax/Strict sessions (or short-lived JWT + rotating refresh token), CSRF protection, MFA-ready design, strict RBAC, login throttling, audit log table, and zero default production passwords.
4. **Live Vercel Headers Verification:** **Unverified** — live browser subagent tool policy blocked `evaluate_script` and did not expose response headers. Configure explicit security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`) inside `vercel.json` in Phase 02 and verify on staging preview.
