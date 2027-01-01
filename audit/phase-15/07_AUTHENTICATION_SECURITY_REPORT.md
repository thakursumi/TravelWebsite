# 07 — Authentication Security Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

---

## 1. Implementation Architecture

- **Password Hashing ([crypto.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/auth/crypto.ts)):** `scrypt` with per-password random salt (`scrypt$...`) + constant-time `timingSafeEqual` comparison (`auth.test.ts` verified unique hashes per call).
- **Session Tokens:** Cryptographically opaque random tokens (stored strictly as **SHA-256 hashes** in `sessions.token_hash`), `12`-hour expiry, revocable via `revoked_at`.
- **Cookie Security ([auth.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/auth.ts)):** `HttpOnly; SameSite=Lax; Path=/; Max-Age=43200; Secure` (in `NODE_ENV=production`), matched on logout clearing (Phase 15 fix).
- **No Hardcoded Credentials:** Initial admin created exclusively via `npm run admin:create` reading `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_ROLE` env vars.
- **User Enumeration Protection:** Login returns identical generic `"Invalid email or password."` (`401`) for unknown email, disabled account, or wrong password.
- **CSRF Defense:** `SameSite=Lax` + Phase 15 `csrfOriginGuard` validating `Origin` host on all mutating `/api/auth` & `/api/admin` requests.

---

## 2. Executed Authentication Lifecycle Tests ([phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json))

| Test Case | Expected | Actual | Result |
| --- | :---: | :---: | :---: |
| Missing session cookie → `GET /api/admin/overview` | `401` | `401` | **PASS** |
| Invalid Bearer token → `GET /api/admin/overview` | `401` | `401` | **PASS** |
| Bad password → `POST /api/auth/login` | `401` | `401` | **PASS** |
| Cross-origin `POST /api/auth/login` (`Origin: https://evil.example`) | `403` | `403` | **PASS** |
| Valid login (`NODE_ENV=production`) | `200` + `HttpOnly; SameSite=Lax; Secure` | `200` + verified cookie flags | **PASS** |
| CSRF rogue Origin on `PATCH /api/admin/settings/brand_name` | `403` | `403` | **PASS** |
| Logout → replay old cookie on `GET /api/auth/me` | `200` → `401` + `; Secure` clear cookie | `200 / 401` | **PASS** |
| Disabling staff user (`analyst`) → immediate session replay + re-login | `401` / `401` | `200/200/401/401` | **PASS** |
| Final active `super_admin` self-disable protection | `409` | `409` | **PASS** |
| Brute-force login rate limit (`10` / `15` min via `X-Forwarded-For`) | `429` | **`429`** | **PASS** |
| Unit test: `scrypt` hashing & SHA-256 opaque token | Pass | `2/2` PASS | **PASS** |

---

## 3. Unimplemented / Deferred Auth Items (Documented Honestly)

- **Self-service password reset flow:** Not yet implemented (requires verified outbound email provider + expiring single-use reset tokens).
- **Expired-session TTL unit check:** Server checks `Date.parse(row.expires_at) <= Date.now()` in [middleware/auth.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/middleware/auth.ts); add a scheduled cleanup job deleting expired/revoked rows older than retention policy.
- **MFA (TOTP / Passkeys):** Recommended prior to live multi-staff financial operations (`super_admin` / `admin` issuing refunds).
- **Distributed Rate Limit Store:** `express-rate-limit` currently uses in-memory store (single Node process). Switch to Redis if scaling to multiple API instances.
