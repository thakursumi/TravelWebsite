# 19 — Backup & Recovery Guide

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

| Asset | Backup Location | Recommended Frequency | Restore Procedure |
| --- | --- | --- | --- |
| Source Code & Config | GitHub (`thakursumi/TravelWebsite`) + tagged release commits | Every merge/release | `git checkout <release-tag>` + redeploy |
| Production DB (SQLite `/data/aurelia.sqlite`) | Host persistent-volume snapshots **+** encrypted off-host backup using `sqlite3 .backup` (never raw `cp` during writes!) | Hourly/daily automated snapshots, `30`-day retention | Stop API → verify backup `PRAGMA integrity_check` in isolated `/tmp` first → replace volume DB → restart → verify `/api/health` + counts |
| Production DB (Future Managed PostgreSQL) | Provider automated PITR + daily encrypted logical `pg_dump` | Continuous PITR + daily `30`-day | Restore to **staging instance** first → verify counts/balances → promote |
| Media Assets (`public/images/` + future R2/S3) | Git repo (static assets) + versioned bucket replication | On upload / daily | Re-sync bucket / redeploy static bundle |
| Env Config Inventory | [.env.example](file:///Users/sumitthakur/Documents/TravelWebsite/.env.example) + password manager / cloud secret manager | Every secret rotation | **Never** store raw secrets in Git or backup docs |
| PDFs & Financial Records | Regenerated deterministically from DB (`quotations`, `bookings`, `payments`, `refunds`) | Tied to DB backup | Reconcile `payments`/`refunds` against **Razorpay Dashboard settlement exports** before declaring restored |

> **Golden Rule:** Never restore an older DB snapshot directly over live production **without** first reconciling any payments, bookings, or customer enquiries received after the snapshot timestamp.
