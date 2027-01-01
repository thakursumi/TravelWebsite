# 17 — Admin Panel Module Readiness & Test Matrix

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

> [!NOTE]
> Honesty policy: Modules backed by live DB CRUD are marked **Verified**, while modules awaiting external provider credentials or not yet built as standalone editors are explicitly labeled below.

---

## 1. Admin Module Status Matrix

| Module | Route / Component | Backend Persistence | Phase 15 Status | Honest Limitations |
| --- | --- | :---: | :---: | --- |
| Executive Dashboard | `/admin` (`AdminCatalogModules.tsx`) | Real SQLite KPIs & charts | **Verified** (Phases 10 & 15) | None |
| Destinations CMS | `/admin/destinations` | SQLite CRUD + draft/publish/archive | **Verified** (Workflow D P15) | Storefront still reads static seed until hosted API wired to public pages |
| Packages CMS & Itinerary Builder | `/admin/packages` | SQLite CRUD + `durationDays` sync + duplicate | **Verified** (Phases 10 & 15) | Same live storefront sync note |
| Journal CMS | `/admin/journal` | SQLite create/status | **Verified** (Phase 10; `safeImageUrl` P15) | Full rich-text editor not yet built |
| Media Library | `/admin/media` | `media_assets` metadata (`44` seeded) | **Verified (Metadata)** | Binary S3/R2/Cloudinary upload pending creds |
| Customer Directory & Consents | `/admin/customers` | SQLite + explicit opt-in flags | **Verified** (Phases 10–11 & 15) | No automated DSAR export/erasure button yet |
| Enquiries & CRM Pipeline | `/admin/enquiries` (`AdminCrmModules.tsx`) | Table/Kanban, `13` statuses, notes, timeline | **Verified** (Workflow A P15) | None |
| Staff Assignment & Rules | `/admin/automations` | `BEGIN IMMEDIATE` round-robin/specialty | **Verified** (Workflow A P15) | None |
| Task Management | `/admin/tasks` | SQLite CRUD + overdue scanner | **Verified** (invalid assignee `400` fixed P15) | None |
| Notifications | Topbar bell (`AdminApp.tsx`) | SQLite per-user unread/read-all | **Verified** (Phase 11) | Push/email notifications pending provider creds |
| Communication Inbox | `/admin/inbox` | Unified Email/WhatsApp thread + templates | **Verified (Dry-Run)** | Live Resend/Brevo/Meta creds pending |
| Automation Workflows & Jobs | `/admin/automations` | `6` workflows + persistent retry queue | **Verified** (Workflow E enabled in P15) | In-process 60s ticker; move to dedicated worker at scale |
| Quotation Builder | `/admin/quotations` (`AdminRevenueModules.tsx`) | Minor-unit math, versions, PDF, `/q/:token` | **Verified** (Workflow B P15) | Live email delivery of link pending creds |
| Booking Management | `/admin/bookings` | Status lifecycle, supplier confirm guard, PDF | **Verified** (terminal `409` fixed P15) | No real supplier GDS/hotel API |
| Payments & Offline Ack | `/admin/payments` | Razorpay adapter + manual ack + receipt PDF | **Verified (Dry-Run)** | Live `rzp_test_`/`rzp_live_` creds pending |
| Refund Management | `/admin/refunds` | Authorized-only (`403`), atomic limit (`409`) | **Verified (Dry-Run)** | Live Razorpay refund verification pending |
| Analytics (CRM & Revenue) | `/admin/analytics`, `/admin/revenue` | Per-currency real aggregates | **Verified** (Phase 11–12 & 15 RBAC) | None |
| Newsletter Subscribers | `/admin/newsletter` | SQLite consent + status list | **Verified** (Phase 09–10 & 15 RBAC) | No bulk campaign mailer UI |
| Staff & Permissions | `/admin/staff` | `6` roles, `33` perms, last `super_admin` `409` | **Verified** (`90/90` P15) | No self-service password reset / MFA |
| Business Settings | `/admin/settings` | `5` allowlisted keys (`10 KB` cap P15) | **Verified** | Verified legal entity/GSTIN/socials owner-pending |
| Audit Logs | `/admin/audit-logs` | Immutable action/actor/requestId trail | **Verified** (`27` rows in P15 QA) | No archival/CSV export yet |
| **Homepage CMS / Experiences / Accommodations Editors** | **Not built separately** | Seeded categories (`travel_categories`) only | **Incomplete (Documented)** | Managed via static source until dedicated CMS UIs added |
| **SEO Management UI** | **Not built separately** | Automated via `useSEO()` + `generate-sitemap.ts` | **Incomplete (Documented)** | No admin UI override for meta titles/descriptions yet |

---

## 2. Admin Indexing & Responsive Verification

- **`X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store`** confirmed on `/admin` and `/admin/dashboard`.
- **`<meta name="robots" content="noindex, nofollow">`** confirmed rendered by headless Chromium on `/admin`.
- **`11` viewports (`320px–2560px`)** verified **`0` horizontal overflows** on `/admin`.
