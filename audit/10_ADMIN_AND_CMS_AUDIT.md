# 10 — Admin Panel & CMS Audit

**Scope:** Complete repository search and API route check for any existing administrative dashboard, CMS, CRM, authentication, or staff tooling.

---

## 1. Current Status: **COMPLETELY ABSENT**

Verified across all files in `src/`, `server/src/`, and `scripts/`:
- **No `/admin` route** exists in [src/App.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/App.tsx) (visiting `/admin` renders `NotFoundPage`).
- **No `/api/admin/*` or auth endpoints** exist in [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) (verified `GET /api/admin` -> `404`).
- **No database tables** exist for users, roles, sessions, destinations, packages, itineraries, journal posts, media assets, quotes, bookings, payments, newsletter subscribers, notifications, settings, or audit logs.

| Module | Exists? | Status |
| --- | --- | --- |
| Admin authentication & MFA | No | Missing |
| Executive KPI dashboard | No | Missing |
| Customer records (CRM) | No | Missing |
| Enquiry CRM & lead pipeline | No | Missing (write-only `enquiries` table) |
| Package CRUD | No | Missing (hardcoded `src/data/travel.ts`) |
| Destination CRUD | No | Missing (hardcoded `src/data/travel.ts`) |
| Day-by-day itinerary builder | No | Missing |
| Journal / article CMS | No | Missing (hardcoded `src/data/travel.ts`) |
| Media library & asset manager | No | Missing (static `public/images/`) |
| Quotation builder & PDF/link sender | No | Missing |
| Booking & traveler manifest management | No | Missing |
| Payment tracking & reconciliation | No | Missing |
| Newsletter subscriber management | No | Missing (`localStorage` only) |
| Notifications (email/WhatsApp/in-app) | No | Missing |
| Staff accounts & RBAC roles | No | Missing |
| Business settings (brand/SEO/contact/currency) | No | Missing |
| Audit logs | No | Missing |

---

## 2. Target Architecture Plan for Aurelia Concierge Admin & CMS (Phases 09–12)

### 2.1 Security & Authentication Foundation (Zero Shortcuts)
- **No hidden routes, no default production passwords, no client-only auth gates.**
- Separate `/admin` route bundle (lazy-loaded, `noindex, nofollow`, excluded from `sitemap.xml`).
- Server-enforced session auth (`HttpOnly`, `Secure`, `SameSite=Strict/Lax`) backed by Postgres `sessions` table + Argon2id password hashing + CSRF token + login rate limiting + optional TOTP MFA.
- **RBAC Roles:** `OWNER` / `ADMIN` (full access + settings + staff), `EDITOR` (destinations, packages, journal, media), `CONCIERGE` / `AGENT` (assigned leads, customers, itineraries, quotes, bookings), `FINANCE` (invoices, payments, refunds read/write), `VIEWER` (read-only analytics).

### 2.2 Core Relational Database Entities (PostgreSQL)
1. `users`, `roles`, `sessions`, `audit_logs`
2. `customers`, `enquiries`, `enquiry_notes`, `enquiry_tasks`, `itinerary_requests`
3. `destinations`, `travel_styles`, `destination_styles`, `media_assets`
4. `packages`, `package_styles`, `package_days` (ordered itinerary builder), `package_inclusions`, `package_faqs`, `package_gallery`
5. `journal_articles`, `journal_sections`, `newsletter_subscribers`
6. `quotes`, `quote_line_items`, `bookings`, `booking_travelers`, `payments`
7. `business_settings` (verified company name, address, phone, WhatsApp, social URLs, default currency/tax, privacy policy version)

### 2.3 Public Website Synchronization
- Public catalog APIs (`GET /api/destinations`, `GET /api/packages`, `GET /api/journal`, `GET /api/settings`) serve **published** records only (`status = 'published'`), cached at CDN edge with tag/path revalidation triggered whenever an admin publishes an update.
- Admin edits reflect immediately on the public site via draft -> preview -> publish workflow.

### 2.4 Admin UI Modules (Using `shadcn/ui` DataTable + Forms)
- **Lead & CRM Pipeline:** Kanban + table view (`New -> Qualified -> Proposal Sent -> Negotiating -> Won/Booked -> Lost`), SLA timers, specialist assignment, email/WhatsApp quick actions, internal notes, source tracking.
- **Catalog & Itinerary Builder:** Drag-reorder day-by-day builder, hotel tier tags, seasonal pricing brackets, inclusion templates, SEO metadata editor (`title`, `description`, `ogImage`, JSON-LD preview).
- **Media Manager:** Upload validation (MIME magic bytes, max size, strip EXIF), auto-generate AVIF/WebP responsive variants (`480w/800w/1200w/1600w`), alt-text enforcement, usage-reference tracker preventing broken deletes.
- **Quotes & Bookings:** Versioned quote PDF/web-view shareable link, payment milestone schedules (deposit/balance), Razorpay/Stripe webhook verification, automated receipts & cancellation tracking.
- **Audit Log & Compliance:** Immutable log of every login, lead read/export, PII edit, price change, and publish action; GDPR/DPDP export & erasure tools.
