# 07 — Authentication Report

**Files:** `server/src/auth/crypto.ts`, `server/src/middleware/auth.ts`, `server/src/routes/auth.ts`, `server/src/scripts/create-admin.ts`

- **Password hashing:** Node `scryptSync` (`N=16384, r=8, p=1`, 64-byte derived key, unique 16-byte random salt per user), compared with `timingSafeEqual`.
- **Sessions:** 32-byte CSPRNG opaque token stored exclusively as a **SHA-256 hash** (`sessions.token_hash`). Sent in `HttpOnly; SameSite=Lax; Path=/` cookie (`Secure` enabled when `NODE_ENV=production`) with `12h` expiry. Also accepts `Authorization: Bearer <token>` for non-browser API clients.
- **Revocation:** `POST /api/auth/logout` stamps `revoked_at` in SQLite; subsequent `/api/auth/me` immediately returns **`401`**.
- **Brute-force defense:** `loginLimit` enforces `10` attempts / `15` min per IP.
- **Zero default passwords / bypasses:** Initial administrator accounts are created explicitly via `npm run admin:create` reading `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD` (`≥ 12` chars required), and `ADMIN_ROLE` strictly from environment variables.
- **No hash leakage:** Neither `/api/auth/me` nor `/api/admin/staff` ever selects or returns `password_hash`.
- **Password reset note:** Email-based self-service password reset remains pending Phase 11 transactional email provider setup.
