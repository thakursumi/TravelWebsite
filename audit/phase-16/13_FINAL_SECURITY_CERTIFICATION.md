# 13 — Final Security Certification

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

> [!WARNING]
> **Security Classification:** **Code-Level Hardened — Live Certification Pending Deployment & Dependency Upgrades.** Do **not** treat this document as a third-party penetration test or live PCI/ISO certification.

## Verified Controls (Phases 09–16)
- **Authentication:** `scrypt` salted hashes + `timingSafeEqual`, opaque SHA-256-hashed `sessions`, `HttpOnly; SameSite=Lax; Secure` cookies (opt-in `COOKIE_SAMESITE=none` forcing `; Secure`), immediate session revocation on logout & staff disable, brute-force rate limit (`429`), last `super_admin` disable guard (`409`), zero hardcoded credentials/bypasses.
- **Authorization:** Server-side `requireAuth` + `requirePermission()` across `33` permissions × `6` roles (**`90 / 90`** matrix matches).
- **CSRF / CORS / Headers:** `csrfOriginGuard` on mutating `/api/auth` & `/api/admin`, strict `CORS_ORIGIN`, Helmet CSP (synced w/ Razorpay), HSTS, `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `X-Robots-Tag: noindex, nofollow`, `no-store` on private/auth/portal/webhook paths, `/api/docs.json` hidden in prod (`404`).
- **Injection / XSS / Media:** `0` dangerous DOM/JS sinks, `100%` parameterized SQL, `safeImageUrl`, anchored media regex (`../`, `.html`, `image/svg+xml`, `javascript:` rejected `400`), `10 KB` settings cap, `64 KB` JSON cap (`413`), honeypot (`400`), `emailTemplates` HTML escaping.
- **Financial & Webhooks:** Server-derived minor-unit pricing, HMAC-SHA256 verification (Razorpay/Meta/Resend Svix `300s`/Brevo), `UNIQUE` replay deduplication, cross-booking `403`, terminal state `409` guards, zero raw card data handled.
- **Secrets & Git Scan:** `0` live secrets in code or tracked `.env`/`.sqlite`/`.pem`; `AKIA` history match confirmed false positive inside tracked `node_modules/`.
- **Container Hardening:** `Dockerfile` runs as non-root `USER node`, `.dockerignore` excludes `.env*`, `server/data/*.sqlite*`, `audit`, `.git`.

## Open Security Items (Before/At Live Launch)
1. Live Vercel security headers **not active yet** (stale Phase 01 deploy).
2. `npm audit`: **`20` advisories** (`3` runtime major-upgrade items: `zod@4`, `react-router-dom@7`; `17` dev/build-only) — see [14_DEPENDENCY_VULNERABILITY_REPORT.md](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/14_DEPENDENCY_VULNERABILITY_REPORT.md).
3. `node_modules/` & `dist/` tracked in Git (`ISS-004` partial).
4. Missing TOTP MFA, self-service password reset, Redis distributed rate limiter, and signed newsletter unsubscribe token.
5. Legal/DPDP/GDPR policy approval by qualified counsel.
