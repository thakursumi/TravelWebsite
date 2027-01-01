# 01 — Backend Architecture

**Project:** Aurelia Journeys · **Phase:** 09 of 16  
**Stack Selected:** Node.js + Express `4.21.2` + `better-sqlite3` `11.7.0` (WAL mode) + Zod `3.24.1` + Helmet `8.0.0` + `express-rate-limit` `7.5.0` + Node built-in `node:crypto` (`scrypt`, `SHA-256`, `CSPRNG`).  
**Justification:** Extends the existing repository backend directly with `0` new npm dependencies and zero unprovisioned cloud infrastructure (no external MongoDB/Postgres URI or S3 key exists in this environment).

## Module Layout

- `server/src/index.ts` — App assembly, Helmet CSP, CORS allowlist (`credentials: true`), `X-Request-Id`, rate limiting, graceful WAL checkpoint shutdown.
- `server/src/database/db.ts` — Idempotent SQLite WAL schema (`13` tables, `12` indexes), health check, shutdown helper.
- `server/src/database/seed.ts` — Repeatable non-destructive catalog seed (`INSERT OR IGNORE`).
- `server/src/database/enquiries.ts` — Atomic enquiry & itinerary transaction writers with CSPRNG `AJ-*` references.
- `server/src/database/audit.ts` — Structured non-PII admin audit logger.
- `server/src/auth/crypto.ts` — `scrypt` password hashing (`timingSafeEqual`) & opaque session token SHA-256 hashing.
- `server/src/auth/rbac.ts` — `6` roles × `17` explicit permissions matrix.
- `server/src/middleware/auth.ts` — `requireAuth` (HttpOnly cookie or Bearer token) + `requirePermission`.
- `server/src/routes/publicCatalog.ts` — Public catalog, search/filter/sort, recommendations, settings, newsletter.
- `server/src/routes/auth.ts` — Login, logout (DB session revocation), `/me`.
- `server/src/routes/admin.ts` — RBAC-protected CRM, CMS, media metadata, newsletter, settings, staff, and audit log endpoints.
- `server/src/scripts/seed.ts` & `server/src/scripts/create-admin.ts` — Explicit CLI provisioning (`npm run db:seed`, `npm run admin:create`).
- `server/openapi.json` — OpenAPI 3.1 contract (disabled in `NODE_ENV=production`).
