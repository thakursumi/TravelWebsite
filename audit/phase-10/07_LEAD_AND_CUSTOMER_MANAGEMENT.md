# 07 — Lead & Customer Management Report

**Phase:** 10 of 16  
**Components:** `EnquiriesView` & `CustomersView` in [AdminOpsModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminOpsModules.tsx#L14-L246)  
**Endpoints:** `/api/admin/enquiries*` & `/api/admin/customers*` in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts#L105-L245)

## 1. Enquiries & Lead Pipeline (`EnquiriesView`)

- **Dual view modes:** Toggle cleanly between **Table** view and **Kanban board** view.
- **Pipeline stages (`ENQUIRY_STATUSES`):** `new`, `reviewing`, `quoted`, `won`, `closed`, `archived` (6 columns).
- **Drag-and-drop + accessible fallback:** Kanban cards support HTML5 drag-and-drop between columns for roles with `enquiries:write` (`super_admin`, `admin`, `travel_consultant`), paired with an inline `<select>` status control on every card and table row for keyboard/mobile usability.
- **Search & filters:** UI search queries `reference_number`, `full_name`, `email`, and `destination`. Backend additionally accepts `status`, `type` (`package`, `contact`, `callback`, `itinerary`), `limit` (max `100`), and `offset`.
- **Detail drawer & internal CRM notes:** Clicking `Details` (Table) or `Open` (Kanban) reveals traveller contact details, package/destination, travel date, party size, message, and an editable `internal_notes` textarea (max `3,000` chars, persisted via `PATCH /api/admin/enquiries/:ref`).
- **Audit trail:** Every status or note mutation logs `enquiry.status_updated` or `enquiry.notes_updated` with `request_id`.
- **Kanban verification:** Screenshot [admin-enquiries-kanban-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/screenshots/admin-enquiries-kanban-1440.png) shows `NEW: 1` (`Rohan Kapoor · Switzerland`) and `QUOTED: 1` (`Asha Verma · Bali`), confirming `kanbanPersistencePass: true` in [phase-10-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/results/phase-10-qa.json).

## 2. Customer Records (`CustomersView`)

- **Directory listing:** Displays active customers (`full_name`, `email`, `phone`, `communication_preference`, `status`). Soft-deleted rows (`status = 'deleted'`) are excluded server-side.
- **Create customer:** Slide-over drawer (`POST /api/admin/customers`) validated by Zod (`fullName`, `email`, `phone`, `communicationPreference`, `notes`), logged as `customer.created`.
- **API update support:** `PATCH /api/admin/customers/:id` updates profile fields, `notes`, and `status` (`active`/`archived`), logged as `customer.updated`.

## 3. Honest Limitations & Pending CRM Features

- **Manual customer linkage:** Enquiries do not yet auto-create or link `customers` rows by email; consultants create customer records separately or via future CRM conversion workflow.
- **UI edit/search for Customers:** `CustomersView` currently renders Create + List; connecting the existing `PATCH /api/admin/customers/:id` and `q=` search param in the UI is pending.
- **Lead assignment & follow-ups:** Staff assignee dropdowns, task reminders, quotation generation, and customer communication timelines (email/WhatsApp logs) belong to future phases.
- **Minor visual polish:** Search input placeholder inside `EnquiriesView` clips slightly at default input width (`Search ref, name, email, d`); widen to `min-width: 260px`.
