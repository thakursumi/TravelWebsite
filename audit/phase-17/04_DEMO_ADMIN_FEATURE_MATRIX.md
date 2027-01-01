# 04 — Demo Admin Feature Matrix

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys

Every module below runs live against that visitor's isolated SQLite database — **zero static mock-toast buttons**.

| Module | Route (`/demo-admin/...`) | Source Component | Interactive Demo Actions |
| --- | --- | --- | --- |
| Executive Dashboard | `/demo-admin` | `AdminCatalogModules.tsx` | Live KPIs (`20` dest, `40` pkg, `100` cust, `60` enq, `10` journal, `15` NL), charts, recent audit logs |
| CRM Analytics | `/demo-admin/analytics` | `AdminAutomationModules.tsx` | Status/source/destination/consultant workload charts |
| Destinations CMS | `/demo-admin/destinations` | `AdminCatalogModules.tsx` | Create, edit, publish/draft/archive (syncs to `/demo-preview`) |
| Packages & Itineraries | `/demo-admin/packages` | `AdminCatalogModules.tsx` | Create, edit price/summary, add/edit/sync day-wise itinerary, duplicate, archive |
| **Travel Experiences** *(Bonus)* | `/demo-admin/experiences` | `DemoBonusModules.tsx` | Create, toggle draft/published (syncs to `/demo-preview`) |
| **Accommodations** *(Bonus)* | `/demo-admin/accommodations` | `DemoBonusModules.tsx` | Create fictional stays, toggle draft/published (syncs to `/demo-preview`) |
| Leads & Pipeline (Kanban) | `/demo-admin/enquiries` | `AdminCrmModules.tsx` | Table/Kanban, `13` canonical statuses, consultant assignment, internal notes, timeline |
| Follow-up Tasks | `/demo-admin/tasks` | `AdminCrmModules.tsx` | Create, filter (`overdue`/`today`/`completed`), complete tasks |
| Communication Inbox | `/demo-admin/inbox` | `AdminCrmModules.tsx` | View simulated email/WhatsApp threads, preview `9` templates, simulated send |
| Customers & Consent | `/demo-admin/customers` | `AdminOpsModules.tsx` | Explore `100` fictional profiles, edit opt-in preferences |
| Quotations Builder | `/demo-admin/quotations` | `AdminRevenueModules.tsx` | Create minor-unit quotes, revise versions, publish, **download real `%PDF-1.4` PDF** |
| Bookings | `/demo-admin/bookings` | `AdminRevenueModules.tsx` | Manage booking status, supplier confirmation guard, **download booking PDF** |
| Payments & Refunds | `/demo-admin/payments` | `AdminRevenueModules.tsx` | View simulated transactions, offline ack, **download receipt PDF**, refund guards |
| Revenue Operations | `/demo-admin/revenue` | `AdminRevenueModules.tsx` | Per-currency quoted/booked/collected/outstanding analytics |
| **Approval & Payment Simulator** *(Bonus)* | `/demo-admin/simulator` | `DemoBonusModules.tsx` | Simulate client quotation acceptance + payment `success` / `failure` |
| **Homepage CMS** *(Bonus)* | `/demo-admin/homepage-cms` | `DemoBonusModules.tsx` | Edit announcement, hero eyebrow/headline/subcopy & featured destination → `/demo-preview` |
| **SEO Manager** *(Bonus)* | `/demo-admin/seo` | `DemoBonusModules.tsx` | Inspect & edit demo route titles, descriptions & robots directives |
| Journal CMS | `/demo-admin/journal` | `AdminOpsModules.tsx` | Create & publish demo stories |
| Media Library | `/demo-admin/media` | `AdminOpsModules.tsx` | Browse `28` unique assets & register safe `/images/*.jpg` metadata |
| Automation & Jobs | `/demo-admin/automation` | `AdminAutomationModules.tsx` | Explore `6` workflows, assignment rules, run/retry/cancel jobs |
| Newsletter | `/demo-admin/newsletter` | `AdminOpsModules.tsx` | Explore `15` consented `@example.com` subscribers |
| Business Settings | `/demo-admin/settings` | `AdminOpsModules.tsx` | Edit `5` allowlisted demo settings |
| Staff & Roles | `/demo-admin/staff` | `AdminOpsModules.tsx` | Explore `6`-role sandbox (`super_admin`..`analyst`) & last-admin guard |
| Audit Logs | `/demo-admin/audit-logs` | `AdminOpsModules.tsx` | Real session mutation audit trail |
| Guided Client Tour | Top bar → `Guided Tour` | `AdminApp.tsx` | Optional `9`-step interactive tour (`Next`/`Previous`/`Exit Tour`) |
