# 20 — Rollback & Incident Response Guide

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

## 1. Release Baseline References
- **Previous Live Vercel Commit (stale Phase 01):** `b687de1f` (`main` on `thakursumi/TravelWebsite`)
- **Current Local Release Candidate:** Phases 02–16 working tree (commit & tag e.g. `v1.0.0-rc1` upon owner approval — **do not force-push**).

## 2. Rollback Sequence (Zero Financial Data Loss)
1. **Frontend (Vercel):** Open Vercel Deployments → select last known-good production deployment → **Promote to Production** (instant CDN rollback, ~seconds).
2. **Backend Container (Railway / Render):** Redeploy previous tagged Docker image/commit. Because all SQLite schema migrations (`CREATE TABLE IF NOT EXISTS` / additive `ALTER TABLE`) are backward-compatible, **do NOT roll back the database**!
3. **Database Protection:** Never revert or overwrite DB rows containing real enquiries, accepted quotations, bookings, payments, or refunds. Fix forward with a targeted migration after taking a backup snapshot.
4. **Webhook Continuity:** Keep `/api/webhooks/{razorpay,meta-whatsapp,resend,brevo}` reachable; Razorpay/Meta retry failed deliveries automatically, and `UNIQUE(external_event_id)` safely deduplicates replays.
5. **Post-Rollback Smoke:** Verify `/api/health` (`200`), `/` (`200`), `/admin` login, and recent `audit_logs` + payment totals match Razorpay Dashboard.

## 3. Incident Response Quick Playbook
- **Suspected secret leak:** Immediately rotate compromised key in provider dashboard (Razorpay/Resend/Brevo/Meta) → update cloud env vars → restart API → inspect `audit_logs` & `webhook_events`.
- **Compromised staff account:** `super_admin` sets staff `status = 'disabled'` via `/admin/staff` (immediately revokes **all** active sessions in DB!) → inspect `audit_logs` → rotate creds.
- **Payment mismatch / failed capture:** Do **not** manually mark booking confirmed; check `payments` row (`provider_order_id`), cross-check Razorpay Dashboard, verify `RAZORPAY_WEBHOOK_SECRET`, replay/reconcile once verified.
- **API `503` degraded:** Inspect container logs (`requestId` JSON entries, zero PII logged), check `/data` disk space & permissions, confirm SQLite WAL integrity.
