# 11 — Admin Security Report

**Phase:** 10 of 16  
**Auth Router:** [auth.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/auth.ts)  
**Bootstrap Script:** [create-admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/scripts/create-admin.ts)  
**Admin Router:** [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts)  
**Server Middleware:** [index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts)

## 1. Authentication & Session Controls

- **Zero hardcoded credentials / bypasses:** No default username, password, magic header, or dev-bypass flag exists anywhere in frontend or backend code.
- **Authorized initial admin provisioning:** Run `npm run admin:create` with environment variables `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD` (`>= 12` chars), and optional `ADMIN_ROLE` (default `super_admin`). Existing emails are rejected rather than overwritten.
- **Password hashing:** `scrypt` with timing-safe comparison (`server/src/auth/crypto.ts`).
- **Session storage:** Opaque random tokens stored hashed (SHA-256) in `sessions` table with `expires_at` (`12` hours) and `revoked_at`.
- **Cookie flags:** `HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`, appending `; Secure` when `NODE_ENV=production`.
- **Brute-force protection:** `POST /api/auth/login` uses `express-rate-limit` (`10` attempts per `15` minutes).
- **Logout revocation:** `POST /api/auth/logout` sets `revoked_at`, clears cookie, and writes `auth.logout` to `audit_logs`.
- **Account lockout protection:** Disabled accounts (`status !== 'active'`) cannot authenticate (`401`). Final active `super_admin` cannot be disabled or demoted (`409`).

## 2. Authorization, Input Validation & Headers

- **Default-deny middleware:** `router.use(requireAuth)` protects every `/api/admin/*` route; individual handlers enforce `requirePermission(...)`.
- **Schema validation:** Every mutating endpoint parses `req.body` through `zod` schemas, stripping unknown keys and enforcing lengths, enums, slug regexes, positive prices, and itinerary day synchronization.
- **Parameterized SQL:** All `better-sqlite3` queries use bound `?` parameters; dynamic `WHERE` clauses assemble only static SQL fragments.
- **Security headers:** `helmet` CSP, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `x-powered-by` disabled, per-request `X-Request-Id`.
- **OpenAPI exposure:** `/api/docs.json` is disabled (`404`) when `NODE_ENV=production`.
- **Audit logging:** Auth events, staff changes, CMS creations/edits/status changes, itinerary updates, enquiry notes/status moves, customer updates, media registrations, and settings updates all record actor, entity, metadata, and `request_id` into `audit_logs`.

## 3. Expected HTTP `401` / `409` Responses During E2E QA

In [phase-10-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/results/phase-10-qa.json), `consoleErrors: 2` reflects two **expected and desired** HTTP security responses:

1. **`401 Unauthorized`** — Initial logged-out probe `GET /api/auth/me` on `/admin` load before signing in (correctly gates access behind `AdminLoginPage`).
2. **`409 Conflict`** — Intentional negative test attempting to disable the sole active `super_admin` account (correctly refused by backend protection).

## 4. Remaining Security & Ops Items

- **Password reset & MFA:** Self-service password reset tokens and TOTP/passkey 2FA are not yet implemented.
- **CSRF defense-in-depth:** `SameSite=Lax` mitigates cross-site POST/PATCH in modern browsers; adding explicit Origin verification or CSRF token header is recommended before separate-origin API deployment.
- **Dependency advisories:** `20` npm advisories previously logged in Phase 01 remain tracked for Phase 14 security remediation.
- **Session cleanup job:** Expired/revoked rows accumulate in `sessions` until periodic pruning is scheduled.
- **Note on `GET /api/admin/audit-logs`:** Append-only via application routes (`GET` only; no `PATCH`/`DELETE` handlers).
