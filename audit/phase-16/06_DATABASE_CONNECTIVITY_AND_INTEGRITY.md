# 06 — Database Connectivity & Integrity

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

---

## 1. Local & Container Database Status

| Environment | Engine / Path | Status | Evidence |
| --- | --- | :---: | --- |
| Local QA (isolated) | SQLite WAL (`/tmp/aurelia-p15-qa.sqlite`, deleted post-run) | **Verified** | `27` tables, `34` indexes, `integrity_check: ok`, **`0` FK violations** |
| Dev Workspace DB | `server/data/aurelia.sqlite` (git-ignored) | **Preserved untouched** | Not overwritten by QA or Phase 16 tests |
| Production Cloud Database | Managed PostgreSQL **or** persistent `/data/aurelia.sqlite` volume | **NOT PROVISIONED** | No cloud DB URI or hosting credentials exist in workspace |

---

## 2. Seeded Content Baseline (Idempotent `runIdempotentSeed()`)

| Entity Table | Seeded Count | Notes |
| --- | :---: | --- |
| `destinations` | **`18`** | Published (incl. `santorini`) |
| `travel_packages` | **`18`** | Published, valid FK `destination_id` |
| `travel_categories` | **`8`** | Published |
| `journal_articles` | **`6`** | Published |
| `media_assets` | **`44`** | Active (`is_conceptual = 1` on generated art) |
| `business_settings` | **`6`** | Safe defaults (`business_timezone = "Asia/Kolkata"`, zero fake GSTIN/address) |
| `assignment_rules` | **`1`** | Default round-robin rule |
| `automation_workflows` | **`6`** | Workflows A–F seeded idempotently |

---

## 3. Migration & Safety Rules for Production

- Schema initialization ([db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts), [crmSchema.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/crmSchema.ts), [revenueSchema.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/revenueSchema.ts)) uses `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, and guarded `ALTER TABLE` column helpers — **100% repeatable/idempotent**.
- Production manifests keep **`AUTO_SEED=false`** by default so existing live records are never overwritten; run `npm run db:seed` **once** against a fresh empty production DB (or flip `AUTO_SEED=true` for first boot only, then revert to `false`).
- Provisioning a **managed encrypted PostgreSQL** cluster before multi-instance scaling eliminates single-disk write contention and enables automated PITR backups + least-privilege network ACLs.
