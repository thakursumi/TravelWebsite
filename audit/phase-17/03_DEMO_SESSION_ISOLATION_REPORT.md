# 03 — Demo Session Isolation Report

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys

---

## 1. Verified Isolation Boundaries ([phase-17-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/results/phase-17-qa.json))

| Isolation Test | Expected | Actual | Result |
| --- | :---: | :---: | :---: |
| Create two simultaneous demo sessions (`Session A`, `Session B`) | Distinct session IDs & DB files | `ds_d2e66cca9fff842b` vs `ds_bd131e59d4abc0df` | **PASS** |
| Replay `Session A` cookie on `GET /api/admin/overview` (prod) | `401` | **`401`** | **PASS** |
| Replay `Session A` cookie on `GET /api/admin/destinations` (prod) | `401` | **`401`** | **PASS** |
| Replay `Session A` cookie on `GET /api/auth/me` (prod) | `401` | **`401`** | **PASS** |
| Forge `Authorization: Bearer <demoToken>` on `/api/admin/overview` | `401` | **`401`** | **PASS** |
| Cross-origin `POST /api/demo/admin/destinations` (`Origin: https://evil.example`) | `403` | **`403`** | **PASS** |
| `Session A` creates `client-a-isle` & edits `homepage-cms` headline | Visible in `A` (`21`), hidden in `B` (`20`) & prod (`404`) | `A=21 B=20 prod=404` | **PASS** |
| `Session A` runs `POST /api/demo/reset` | `A` resets to `20`, `B` untouched | `count=20` | **PASS** |
| Direct SQLite audit of `prodDb` post-QA | `18` dests, `0` cust/enq/q/b/pay | `{"destinations":18,"customers":0,"enquiries":0,"quotations":0,"bookings":0,"payments":0}` | **PASS** |

---

## 2. Session Lifecycle & Abuse Controls

- **TTL:** `4` hours per session (sliding `lastActiveAt` for eviction).
- **Capacity Cap:** `DEMO_MAX_SESSIONS = 40` (oldest inactive session automatically destroyed & unlinked).
- **Creation Rate Limit:** `12` sessions / `15` minutes per IP (`X-Forwarded-For` aware via `TRUST_PROXY`).
- **Cleanup:** Background timer prunes expired `.sqlite`, `.sqlite-wal`, and `.sqlite-shm` files every `10` minutes; graceful `SIGTERM`/`SIGINT` calls `stopDemoCleanup()`.
- **Logout Destruction:** `POST /api/demo/auth/logout` closes and deletes strictly that client's `.sqlite*` files and clears `aurelia_demo_session`.
- **Single-Host Caveat:** In-memory `sessionsByHash` Map + `/tmp/aurelia-demo-sessions` work cleanly on a single Docker instance (Railway/Render). Run sticky sessions or a single container instance; if scaling horizontally later, move session metadata to Redis.
