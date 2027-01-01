# 15 — Deployment Readiness Report

- **Frontend (`Vercel`):** Static `dist/` build passes (`index-BTTHH0Xa.js` `358.19 kB` / `116.28 kB` gz) with `vercel.json` SPA routing and security headers ready. **Blocker:** `vercel` CLI is not installed in this local environment, so live preview/prod deployment has not run yet.
- **Backend (`Express + better-sqlite3`):** Production-ready single-node deployment with `npm run start`, `GET /api/health` readiness probe, graceful `SIGTERM`/`SIGINT` WAL checkpoint shutdown, `TRUST_PROXY`, `CORS_ORIGIN`, `AUTO_SEED`, and `Secure` cookies when `NODE_ENV=production`.
- **Host requirement:** Because SQLite requires a **persistent writable disk**, host the API on a persistent Node service (e.g., Railway volume, Render persistent disk, Fly.io volume, or VPS) rather than ephemeral serverless functions, OR migrate the repository layer to managed PostgreSQL / LibSQL / Supabase before scaling horizontally.
- **No destructive migrations:** Seed script uses `INSERT OR IGNORE` strictly; schema uses `CREATE TABLE IF NOT EXISTS`.
