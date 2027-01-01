# 12 — Database Index Report

All `12` indexes defined idempotently in `server/src/database/db.ts` (in addition to `PRIMARY KEY` and `UNIQUE` constraint indexes on `slug`, `reference_number`, `token_hash`, `email`, and `storage_key`):

| Index | Table | Columns | Query Served |
| --- | --- | --- | --- |
| `idx_enquiries_status_created` | `enquiries` | `(status, created_at DESC)` | Admin CRM inbox listing & status filter |
| `idx_enquiries_type` | `enquiries` | `(type)` | Filter by `package`/`contact`/`itinerary` |
| `idx_enquiries_package_id` | `enquiries` | `(package_id)` | Package lead counts |
| `idx_sessions_user_id` | `sessions` | `(user_id)` | User session cleanup/revocation |
| `idx_sessions_expires_at` | `sessions` | `(expires_at)` | Expired session pruning |
| `idx_destinations_status_region` | `destinations` | `(status, region)` | Public region filtering |
| `idx_packages_status_dest` | `travel_packages` | `(status, destination_id)` | Destination detail linked packages |
| `idx_packages_status_price` | `travel_packages` | `(status, price_from_inr)` | Price range filtering & sorting |
| `idx_packages_status_featured` | `travel_packages` | `(status, featured, sort_order)` | Homepage featured & recommended sort |
| `idx_customers_email` | `customers` | `(email)` | Admin customer lookup |
| `idx_newsletter_status` | `newsletter_subscriptions` | `(status)` | Active subscriber queries |
| `idx_audit_logs_created` | `audit_logs` | `(created_at DESC)` | Paginated admin audit trail |

All list endpoints cap `limit <= 100` to prevent unbounded table scans.
