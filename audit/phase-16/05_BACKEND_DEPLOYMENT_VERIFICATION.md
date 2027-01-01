# 05 — Backend Deployment Verification

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

---

## 1. Cloud Hosting Status
- **Hosted Backend URL:** **NOT DEPLOYED** *(no Railway/Render/Fly/cloud credentials or CLIs exist in this environment; `railway`, `fly`, `flyctl`, `render` all absent).*
- **Deployment Manifests Ready:**
  - [Dockerfile](file:///Users/sumitthakur/Documents/TravelWebsite/Dockerfile) (`node:20-bookworm-slim`, native `better-sqlite3` build, `npm ci`, non-root `USER node`, `/data` persistent mount, `HEALTHCHECK` against `/api/health`)
  - [.dockerignore](file:///Users/sumitthakur/Documents/TravelWebsite/.dockerignore) (excludes `.env*`, `server/data/*.sqlite*`, `node_modules`, `dist`, `audit`, `.git`)
  - [railway.json](file:///Users/sumitthakur/Documents/TravelWebsite/railway.json) (`DOCKERFILE` builder, `/api/health` check, `ON_FAILURE` restart policy)
  - [render.yaml](file:///Users/sumitthakur/Documents/TravelWebsite/render.yaml) (Docker runtime, `1 GB` persistent disk at `/data`, `TEST_DRY_RUN=false`, `AUTO_SEED=false`)

---

## 2. Real Lockfile Defect Caught & Fixed During Phase 16 Docker Build
- **Failure observed:** First `docker build` exited `1` at `npm ci` (`Invalid: lock file's picomatch@2.3.2 does not satisfy picomatch@4.0.7`) — this would have broken Railway, Render, AND Vercel CI `npm ci` installs!
- **Root-cause fix:** Ran `npm install --package-lock-only --ignore-scripts` and confirmed `npm ci --dry-run` passes cleanly without adding any new dependencies.

---

## 3. Verified Production Docker Container Smoke Test (`aurelia-journeys:p16`)

Executed locally on `docker:desktop-linux` (`NODE_ENV=production`, `AUTO_SEED=true`, `TEST_DRY_RUN=false`, `DISABLE_JOB_RUNNER=true`, `DB_PATH=/data/smoke.sqlite`), then stopped and removed cleanly:

| Check | Output | Result |
| --- | --- | :---: |
| `docker build -t aurelia-journeys:p16 .` | `FINISHED` (`131.3s`; `npm ci` + `npm run build` PASS) | **PASS** |
| `GET /api/health` | `{"status":"ok","service":"aurelia-api","database":"connected"}` | **PASS** |
| `GET /api/destinations` `total` | `18` | **PASS** |
| `GET /` | `200` | **PASS** |
| `HEAD /admin` | `HTTP/1.1 200 OK` · `X-Robots-Tag: noindex, nofollow` · `Cache-Control: no-store` | **PASS** |
| `GET /api/docs.json` (prod hidden) | `404` | **PASS** |
| Container runtime user (`whoami`) | `node` (non-root) | **PASS** |
| Cleanup (`docker stop` + `docker rmi`) | `DOCKER_CLEAN` | **PASS** |

> **Next Step:** Connect repository to Railway or Render using the manifests above, attach a persistent disk at `/data` (or migrate to encrypted managed PostgreSQL), set env vars per [03_COMPLETE_ENVIRONMENT_VARIABLE_MATRIX.md](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-16/03_COMPLETE_ENVIRONMENT_VARIABLE_MATRIX.md), seed once, and bootstrap `super_admin` via `npm run admin:create`.
