# 24 — Go-Live Acceptance Checklist

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

Every `[x]` item below is backed by direct tool evidence in Phases 02–16. Every `[ ]` item remains genuinely pending external deployment, credentials, or approval.

## FRONTEND
- [x] Production local build loads cleanly (`dist/`, `4.87s`, Docker `HTTP 200`).
- [ ] Live Vercel production website serves Phases 02–16 *(currently stale `b687de1f`)*.
- [x] All `51` sitemap routes work locally in Chromium (`51 / 51`).
- [ ] Live Vercel direct URL refresh works (`/plan-your-trip`, `/privacy`, `/admin` currently **`404`** live).
- [x] Responsive UI verified (`66 / 66` Chromium checks, `320px–2560px`, `0` overflow).
- [x] Local images load (`139` files, `check:assets` PASS).
- [x] Search, filters, trip planner & honest error feedback verified locally/unit tests.

## BACKEND
- [ ] Backend deployed to cloud host (Railway / Render). *(Docker image verified locally; cloud host absent.)*
- [x] Health endpoint works (`{"status":"ok","database":"connected"}` in Docker smoke).
- [x] SQLite WAL DB connectivity & integrity verified (`27` tables, `34` indexes, `0` FK violations).
- [ ] Production cloud database provisioned & automated backups enabled.
- [x] Private APIs enforce auth + 6-role RBAC (`90 / 90`) + CSRF + rate limits.
- [x] Genuine enquiry persistence & idempotency verified locally (`AJ-270101-FBE70185`).

## ADMIN
- [x] Secure `scrypt` login, logout, session revocation & last `super_admin` guard verified.
- [x] Admin dashboard & CMS CRUD persist to real SQLite DB (Workflow D draft/publish/archive).
- [ ] Public Vercel storefront reads live CMS APIs *(currently static seed)*.
- [x] CRM pipeline, auto-assignment, tasks & notifications verified.

## BUSINESS WORKFLOWS
- [x] Quotation creation, minor-unit pricing, versioning (`410` old token) & PDF verified.
- [x] Customer portal acceptance → booking creation verified (`BK-270101-275CDE`).
- [x] Payment verification, spoofing defense, cross-booking `403` & refund guards verified in **dry-run**.
- [ ] Authorized **Razorpay Test Mode** checkout verified against live gateway.
- [x] External communication status reports truthfully (`skipped_unconfigured` when unconfigured).
- [ ] Live Email (`SPF`/`DKIM`/`DMARC`) & Meta WhatsApp approved templates verified.

## PRODUCTION
- [x] Production manifests (`Dockerfile`, `railway.json`, `render.yaml`, `vercel.json`, `.env.example`) ready.
- [ ] Live production env vars populated on cloud hosts.
- [x] Security code audit & static/secret scans complete (`0` live secrets, `0` dangerous sinks).
- [ ] Non-breaking `npm audit fix` & major dependency upgrade PRs completed.
- [x] Backup & rollback procedures documented ([19](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-16/19_BACKUP_AND_RECOVERY_GUIDE.md), [20](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-16/20_ROLLBACK_AND_INCIDENT_RESPONSE_GUIDE.md)).
- [ ] Legal entity info, GST/tax & counsel-reviewed policies published.
- [ ] Search Console property verified & live sitemap submitted.
- [x] `npm ci` lockfile, `lint`, `typecheck`, `vitest` (`38/38`), `build`, and Docker smoke PASS.
