# 02 — Demo Data Inventory

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys  
**Generator:** [server/src/demo/demoSeed.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/demo/demoSeed.ts) (`_template.sqlite` built deterministically once; copied per client session).

> [!IMPORTANT]
> **Zero Real Customer Data:** Every customer, staff account, email (`guest001@example.com`–`guest100@example.com`, `demo-admin@example.com`), phone (`+91 90000 100XX`), booking, payment, and message is fictional synthetic demonstration data using RFC 2606 `@example.com` domains.

---

## 1. Verified Seeded Record Counts ([phase-17-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/results/phase-17-qa.json))

| Entity Table | Verified Count | Composition / Notes |
| --- | :---: | --- |
| `destinations` | **`20`** | `18` Aurelia destinations + `2` demo showcase (`Bhutan`, `Norwegian Fjords`) |
| `travel_packages` | **`40`** | `18` base + `22` curated demo editions (`Private Edition`, `Family Slow Pace`, `Honeymoon Reserve`, `Autumn Collection`), itineraries synced to `duration_days` |
| `customers` | **`100`** | Fictional names, `@example.com` emails, `+91 90000 100XX`, varied explicit opt-ins |
| `enquiries` | **`60`** | Distributed across **all `13` canonical CRM statuses**, priorities, sources & assigned consultants with `lead_activities` |
| `quotations` | **`35`** | Computed strictly via `computeQuotationTotals()` integer minor-unit INR engine (`0%` invented tax; `25` accepted, `5` sent, `3` viewed, `2` draft) |
| `bookings` | **`25`** | Linked `1:1` to the `25` accepted quotations (`8` paid, `10` deposit paid, `7` awaiting payment; `1` partial refund; `5` marked supplier confirmed) |
| `payments` / `payment_schedules` | Consistent | All `provider = 'demo_simulated'`, `is_verified = 0`, matching `bookings.amount_received_minor` & `outstanding_minor` to the exact paisa |
| `staff_users` | **`6`** | `@example.com` reserved accounts with random unguessable `scrypt` password hashes |
| `crm_tasks` | **`25`** | Includes overdue (`4`), pending, and completed follow-ups |
| `messages` | **`20`** | Alternating `email` / `whatsapp` inbound & outbound threads (`provider = 'demo_simulated'`) |
| `journal_articles` | **`10`** | `6` Aurelia stories + `4` demo editorial field notes |
| `media_assets` | **`28`** | Unique local image keys (`INSERT OR IGNORE` deduplicates shared destination/style thumbnails) |
| `notifications` / `audit_logs` / `newsletter_subscriptions` | `12` / `16` / `15` | Pre-populated operational history & consented `@example.com` subscribers |
| `demo_experiences` | **`8`** | Curated demo travel experiences (CRUD enabled) |
| `demo_accommodations` | **`12`** | Illustrative fictional luxury properties (CRUD enabled) |
| `demo_homepage_cms` | **`1`** | Editable hero eyebrow, headline, subcopy, announcement & featured destination |
| `demo_seo_meta` | **`9`** | Editable demo route meta titles, descriptions & robots directives |
