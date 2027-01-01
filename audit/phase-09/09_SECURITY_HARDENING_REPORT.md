# 09 — Security Hardening Report

## Implemented OWASP Controls (`server/src/`)
- **Input validation & mass-assignment prevention:** Strict Zod schemas on every write route with explicit column binding in parameterized `better-sqlite3` prepared statements (`0` string interpolation SQL).
- **Authentication & session security:** `scrypt` salted password hashes + `timingSafeEqual`; opaque tokens stored as SHA-256 hashes; `HttpOnly; SameSite=Lax; Secure` (prod) cookies; `12h` expiration + DB revocation on logout.
- **Authorization:** Server-enforced `requireAuth` + `requirePermission` across all `/api/admin/*` routes (`401`/`403` proven live).
- **Draft isolation:** Public catalog queries enforce `status = 'published'` (`draft-test-isle` verified `404` publicly).
- **Headers & CORS:** Helmet CSP, `Permissions-Policy`, `strict-origin-when-cross-origin`, `x-powered-by` disabled, exact CORS allowlist with `Vary: Origin`, `32kb` JSON body cap.
- **Rate limiting:** `8/15m` enquiries & planner, `10/15m` login & newsletter (`draft-7` headers).
- **Media path & MIME validation:** Rejects `../` traversal, requires `/images/` prefix, allowlists `image/jpeg|png|webp|avif`, caps size at `5 MB`.
- **Safe error handling:** Malformed JSON `400`, oversized body `413`, generic `500` with `X-Request-Id` (zero stack traces leaked); OpenAPI spec disabled (`404`) when `NODE_ENV=production`.
- **PII minimization:** No internal DB integer `id` on enquiry responses; no `password_hash` on auth/staff responses; audit logs record entity IDs/actions without passwords/tokens.

## Remaining Hardening Backlog
- Cross-site `CSRF` double-submit token if moving auth cookie to cross-site `SameSite=None`.
- External Postgres/managed DB encryption at rest & automated backups.
- `20` npm audit advisories (`4` critical dev, `3` high, `13` moderate) pending approved major dependency upgrades (`vite`, `vitest`, `react-router-dom`, `zod`).
