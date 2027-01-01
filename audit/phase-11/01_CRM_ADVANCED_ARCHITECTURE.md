# 01 — Advanced CRM Architecture

**Phase:** 11 of 16 — Advanced Lead CRM, Communication, Email, WhatsApp & Automation  
**Project:** Aurelia Journeys  
**Dependencies added:** `0` (native `fetch`, `node:crypto`, `better-sqlite3`, `zod`, `express`, `lucide-react`)

## 1. Architectural Continuity

Phase 11 extends—without replacing or duplicating—the Phase 09 SQLite WAL backend and Phase 10 `/admin/*` React console. All existing tables, auth sessions, RBAC rules, CMS modules, and public storefront bundles remain intact.

## 2. Database Extensions (`crmSchema.ts`)

Invoked idempotently at startup via `initCrmSchema(db)` in [db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts#L214-L216), defined in [crmSchema.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/crmSchema.ts):

- **Safe `ALTER TABLE` additions (zero destructive drops):**
  - `enquiries`: `customer_id`, `assigned_to_user_id`, `priority`, `source`, `first_response_at`, `last_activity_at`, `idempotency_key`, `whatsapp_opt_in`, `internal_notes`.
  - `staff_users`: `specializations_json`, `is_available`, `max_active_leads`.
  - `customers`: `enquiry_contact_opt_in`, `whatsapp_opt_in`, `whatsapp_opt_out_at`, `marketing_email_opt_in`, `marketing_whatsapp_opt_in`, `unsubscribed_email_at`, `email_suppressed_reason`.
- **8 new CRM & automation tables:** `crm_tasks`, `notifications`, `lead_activities`, `messages`, `webhook_events`, `assignment_rules`, `automation_workflows`, `background_jobs`.
- **13 new indexes:** including partial unique `idx_enquiries_idempotency` and composite lookup indexes for assignee/status, tasks/due_at, unread notifications, activities, messages, jobs, and webhook replay tracking.

## 3. Unified Service & Route Map

| Component | File | Purpose |
| --- | --- | --- |
| Schema & Migration | [crmSchema.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/crmSchema.ts) | Idempotent migrations, 13 canonical statuses, default routing rule, 6 seeded workflows. |
| Unified Lead Intake | [enquiries.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/enquiries.ts) | Idempotent `saveEnquiry` / `saveItineraryRequest` calling `processNewLeadWorkflow` safely. |
| CRM Workflow Core | [crmWorkflow.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/crmWorkflow.ts) | Activity logger, notifications, exact-email customer resolution, `BEGIN IMMEDIATE` auto-assignment, job enqueue. |
| Email Templates | [emailTemplates.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/emailTemplates.ts) | 9 HTML-escaped responsive templates + zero-send preview. |
| External Providers | [providers.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/providers.ts) | Resend/Brevo email adapter, official Meta WhatsApp Cloud API adapter, `TEST_DRY_RUN` mode, secret-free status inspector. |
| Persistent Job Runner | [jobRunner.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/jobRunner.ts) | SQLite-backed job execution, stale-lock reclaim, exponential backoff, due/overdue task scanner. |
| CRM Admin Router | [crm.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/crm.ts) | Leads, workspace, tasks, notifications, inbox, messages, routing, automations, jobs, integrations, analytics. |
| Verified Webhooks | [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts) | Meta WhatsApp HMAC-SHA256, Resend Svix HMAC-SHA256, Brevo secret header, replay dedupe, monotonic status updates. |
| Admin CRM UI | [AdminCrmModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminCrmModules.tsx) | `EnquiriesView` (13-stage Table + Kanban + Lead Workspace), `TasksView`, `InboxView`. |
| Admin Automation & Analytics UI | [AdminAutomationModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminAutomationModules.tsx) | `AutomationView` (5 tabs incl. sandboxed HTML preview) & `AnalyticsView`. |
| RBAC Matrix | [rbac.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/auth/rbac.ts) | Extended to `25` granular permissions across `6` roles. |

## 4. Bundle Isolation Verified

Public bundles (`index-BNznlPkx.js` `358.76 kB`, `index-BeoQiZeW.css` `173.35 kB`) load zero admin CRM code. Admin console lazy-loads as `AdminApp-RNeIIx77.js` (`93.52 kB` / `19.32 kB` gz) and `AdminApp-CY3QwDD2.css` (`11.68 kB` / `2.91 kB` gz).
