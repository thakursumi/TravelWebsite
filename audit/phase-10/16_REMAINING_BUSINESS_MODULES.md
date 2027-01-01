# 16 — Remaining Business Modules & Roadmap

**Phase:** 10 of 16  
**Status Policy:** Only real, backend-persisted modules are exposed in the `/admin` sidebar. Unbuilt modules are intentionally omitted rather than stubbed with mock UI.

## 1. Completed in Phase 10

- Auth gate (`AdminLoginPage`), cookie sessions, logout revocation, last-`super_admin` guard.
- Collapsible/mobile-safe app shell, role-aware navigation, debounced global search.
- Executive Dashboard (`3 × 2` KPI grid, live SQLite status & destination bar charts, recent audit table).
- Destinations CMS (list/search/filter/create/edit/publish/unpublish/archive w/ active-package guard).
- Packages CMS (list/search/edit/clone/publish/draft) + **Visual Itinerary Builder** (synced `1..N` days).
- Enquiries CRM (Table + 6-column Kanban drag-drop/select + detail drawer + `internal_notes`).
- Customers (list + create; API patch ready).
- Journal CMS (list + publish/unpublish; API create ready).
- Media Library (read-only grid of registered local assets; metadata registration API ready).
- Newsletter list (read-only consented opt-ins).
- Business Settings (allow-listed JSON editor for `5` keys).
- Staff & Roles (`super_admin` provision/enable/disable).
- Audit Logs (read-only paginated trail).

## 2. Pending Modules (Scheduled for Future Phases / Increments)

| Module | Current State | Required Engineering Work |
| --- | --- | --- |
| **Visual Homepage CMS** | Global `business_settings` JSON keys only | Hero slides table, featured destination/package pickers, section toggles, live public hydration. |
| **Quotations & Proposals** | Not started | Versioned quote builder, INR/multi-currency line items, PDF export, customer approval link. |
| **Bookings & Payments** | Not started | Booking lifecycle, payment gateway integration (e.g., Razorpay/Stripe), receipts, reconciliation. |
| **Experiences & Accommodations CMS** | Embedded in destination/package JSON | Normalized tables + admin CRUD editors linked into itineraries. |
| **Full Package & Journal Creation UI** | `POST` APIs live, UI drawers partial | Blank `New package` drawer, `hotelCategory`/inclusions/exclusions/highlights inputs, rich-text Journal editor. |
| **Email / WhatsApp / Notifications** | Not started (Phase 11 target) | Transactional provider (Resend/SES/Postmark), WhatsApp Business API, lead-alert automation. |
| **Direct Media Uploads** | Local asset metadata only (Phase 13 target) | Signed uploads to S3 / Cloudflare R2 / Cloudinary + image resizing/WebP pipeline. |
| **Production DB & Public Cutover** | Local SQLite WAL; static public TS data | Managed Postgres/hosted Node deployment, `VITE_API_BASE` cutover, automated backups, SSR/prerender SEO (Phase 15). |
| **Analytics & Reporting Exports** | Totals + 2 bar charts | Date-range filters, `enquiriesByType` chart UI, travel-month breakdown, CSV exports, revenue funnel. |
| **Auth Hardening** | `scrypt` + `HttpOnly` cookie + rate limit | Password reset email flow, optional TOTP MFA, explicit CSRF header, expired-session cleanup cron. |
| **Customers UI Enhancements** | List + Create only | Wire existing `PATCH /api/admin/customers/:id`, search bar, and enquiry-to-customer linkage. |
| **Minor Admin UI Polish** | Documented in reports `02` & `07` | Widen Kanban search input (`min-width: 260px`), optional route-level role redirect banner. |
