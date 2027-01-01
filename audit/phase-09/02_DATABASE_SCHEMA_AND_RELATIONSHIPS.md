# 02 — Database Schema and Relationships

**Engine:** SQLite (`better-sqlite3`, `journal_mode = WAL`, `foreign_keys = ON`)  
**Path:** Configurable via `DB_PATH` (default `server/data/aurelia.sqlite`, gitignored).

## Tables (`13`)

1. `enquiries` — Public lead submissions (`reference_number` UNIQUE, `type`, contact fields, `destination`, `package_id`, `travel_date`, `adults`, `children`, `budget_min/max`, `travel_style`, `message`, `contact_preference`, `consent_given`, `status`, timestamps).
2. `itinerary_requests` — 1:1 extension of `enquiries` (`enquiry_id` UNIQUE FK `ON DELETE CASCADE`, `destinations`, `date_flexibility`, `travel_duration`, `preferences`, `special_occasion`, `requirements`).
3. `staff_users` — Admin/staff accounts (`email` UNIQUE, `full_name`, `password_hash` scrypt, `role`, `status`, timestamps).
4. `sessions` — Active revocable sessions (`token_hash` UNIQUE SHA-256, `user_id` FK `ON DELETE CASCADE`, `expires_at`, `revoked_at`).
5. `customers` — CRM customer records (not blindly auto-merged across unverified emails/phones; protected behind `customers:read|write`).
6. `destinations` — `id` PK, `slug` UNIQUE, location/copy/media fields, JSON arrays for experiences/styles/practical info, `status` (`published|draft|archived`), `sort_order`.
7. `travel_packages` — `id` PK, `slug` UNIQUE, `destination_id` FK `destinations(id) ON DELETE RESTRICT`, numeric `price_from_inr`, `duration_days/nights`, itinerary/route/FAQ JSON, `featured`, `sample_pricing`, `status`.
8. `travel_categories` — Travel style metadata (`id` PK, `title`, `description`, `image`, `status`).
9. `journal_articles` — `slug` PK, article metadata, body/tips JSON, `status`.
10. `newsletter_subscriptions` — `email` UNIQUE, `consent_given`, `consent_at`, `status` (`subscribed|unsubscribed`), `unsubscribe_token_hash`.
11. `media_assets` — `storage_key` UNIQUE, `filename`, `mime_type`, `byte_size`, `alt_text`, `is_conceptual`, `uploaded_by` FK `staff_users(id) ON DELETE SET NULL`, `status`.
12. `business_settings` — `key` PK, `value_json`, `updated_at`.
13. `audit_logs` — `actor_user_id` FK `ON DELETE SET NULL`, `actor_email`, `action`, `entity_type`, `entity_id`, `metadata_json`, `request_id`, `created_at`.

*Future Phase 11–12 extensibility:* Quotations, bookings, payments, communication logs, and tasks attach cleanly via `enquiry_id` / `customer_id` foreign keys without altering existing tables.
