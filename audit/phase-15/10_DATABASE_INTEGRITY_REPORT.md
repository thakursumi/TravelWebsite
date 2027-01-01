# 10 — Database Security & Integrity Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys  
**Engine:** SQLite WAL mode (`PRAGMA foreign_keys = ON`) — isolated test DB `/tmp/aurelia-p15-qa.sqlite` (deleted after verification; production/dev `server/data/aurelia.sqlite` untouched).

---

## 1. Schema Integrity & Health Verification ([phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json))

- **`PRAGMA integrity_check`:** **`ok`**
- **`PRAGMA foreign_key_check`:** **`0` violations**
- **Total Tables:** **`27`** (`13` Phase 09 + `8` Phase 11 CRM + `6` Phase 12 Revenue)
- **Total Indexes:** **`34`** (covering catalog filtering, CRM assignees, tasks, notifications, quotation token hashes, payment orders, webhook deduplication, and idempotency keys)

| Table Group | Table Counts (Post-QA Synthetic Run) |
| --- | --- |
| Catalog & CMS | `destinations: 19` (`18` published + `1` QA archived), `travel_packages: 18`, `travel_categories: 8`, `journal_articles: 6`, `media_assets: 44`, `business_settings: 6` |
| Auth & Audit | `staff_users: 6`, `sessions: 7`, `audit_logs: 27` |
| CRM & Automation | `customers: 1`, `enquiries: 1`, `itinerary_requests: 1`, `crm_tasks: 2`, `lead_activities: 8`, `notifications: 9`, `messages: 1`, `assignment_rules: 1`, `automation_workflows: 6`, `background_jobs: 1`, `webhook_events: 2` |
| Revenue & Payments | `quotations: 2`, `quotation_versions: 3`, `bookings: 2`, `payment_schedules: 3`, `payments: 1`, `refunds: 1` |
| Subscriptions | `newsletter_subscriptions: 0` |

---

## 2. Relational & Monetary Integrity Controls

- **Foreign Keys Enforced:** `travel_packages.destination_id → destinations.id (ON DELETE RESTRICT)`, `bookings.quotation_id → quotations.id (UNIQUE, ON DELETE RESTRICT)`, `payments.booking_id → bookings.id (ON DELETE RESTRICT)`, `refunds.payment_id → payments.id (ON DELETE RESTRICT)`, `itinerary_requests.enquiry_id → enquiries.id (UNIQUE, ON DELETE CASCADE)`.
- **Integer Minor-Unit Money:** All quotation, booking, schedule, payment, and refund figures stored strictly as integer paise/cents (`*_minor`) paired with explicit `currency` (`INR`/`USD`/`EUR`/`GBP`/`AED`). Analytics queries strictly `GROUP BY currency` — never summing mixed currencies.
- **Transactional Atomicity:** `BEGIN IMMEDIATE` transactions guard lead auto-assignment, quotation acceptance→booking creation, payment crediting, offline recording, and refund balance reservation.
- **Idempotency Keys:** `UNIQUE` indexes enforce zero duplicates across `enquiries.idempotency_key`, `messages.idempotency_key`, `background_jobs.dedupe_key`, `webhook_events.external_event_id`, `payments.provider_order_id`, `payments.provider_payment_id`, `refunds.idempotency_key`.
- **Phase 15 State-Transition Hardening:** Blocked revising/declining accepted quotes (`409`), reopening terminal bookings (`409`), and paying/ordering against cancelled bookings (`409`). Validated task `assignedToUserId` exists and is active (`400`) to avoid FK `500` errors.
- **Query Plans (Phase 14 verified):** `7 / 7` core queries hit explicit indexes / covering indexes (zero unexpected full table scans).

---

## 3. Production Database Limitations (Action Required Before Launch)

1. **Hosting Compatibility:** Local SQLite file cannot safely run on Vercel serverless ephemeral storage. Deploy Express API + **encrypted managed PostgreSQL** (or persistent encrypted disk volume with automated daily backups + tested restore drills) before accepting real customer bookings.
2. **Encryption at Rest & Network Isolation:** Not available in local dev SQLite; enforce TLS-only connections, private VPC/subnet access, least-privilege DB role, and automated encrypted snapshots in production.
3. **Note on `newsletter_subscriptions` / `enquiries` uniqueness:** Keep `email` non-unique in `customers` (exact match in `resolveOrCreateCustomer`) to avoid accidental fuzzy merges; monitor duplicate staff-entered manual leads.
