# 02 — Lead Pipeline Verification

**Phase:** 11 of 16  
**UI Component:** `EnquiriesView` in [AdminCrmModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminCrmModules.tsx)  
**API:** `GET /api/admin/leads`, `POST /api/admin/leads`, `GET /api/admin/leads/:ref`, `PATCH /api/admin/leads/:ref` in [crm.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/crm.ts#L59-L299)

## 1. Canonical 13-Stage Pipeline (Legacy-Safe)

`new`, `contact_pending`, `contacted`, `requirements_received`, `qualified`, `quotation_pending`, `quotation_sent`, `negotiation`, `follow_up`, `converted`, `lost`, `closed`, `archived`.

Legacy Phase 10 statuses are migrated cleanly and mapped automatically if supplied (`reviewing → contact_pending`, `quoted → quotation_sent`, `won → converted`). Duplicate dead `EnquiriesView` code in [AdminOpsModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminOpsModules.tsx) was deleted.

## 2. Unified Intake & Idempotency

All public enquiry submissions (`POST /api/enquiries`, `POST /api/itinerary-requests`) plus manual creation (`POST /api/admin/leads`) flow through `saveEnquiry()` / `saveItineraryRequest()` → `processNewLeadWorkflow()`:

1. Accepts optional `X-Idempotency-Key` header or body `idempotencyKey` (partial unique SQLite index prevents duplicate rows on retries — verified `idempotencyDeduplicated: true` in [phase-11-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/results/phase-11-qa.json)).
2. Associates customer strictly by **exact normalized email match** (never fuzzy name merging).
3. Records `source` (`homepage`, `destination_page`, `package_page`, `planner`, `contact_page`, `quick_enquiry`, `manual`, `website`).
4. Runs workflow downstream inside `try/catch` so email/routing failures **never** block enquiry persistence.

## 3. Pipeline & Lead Workspace Features Verified

- **Table + 13-column Kanban views:** Drag-and-drop plus accessible `<select>` stage switcher on every card and row.
- **Server-side filters:** Search (`ref`, `name`, `email`, `destination`, `package_id`), `status`, `priority`, `source`, `assignee` (incl. `unassigned`), `from`/`to` dates, `limit`/`offset`.
- **Lead Workspace Drawer:** Customer summary, consent flags, status/priority/assignee pickers, internal notes, quick Follow-up Task scheduler, Send Approved Email Template, Communication History, and immutable Activity Timeline.
- **First response tracking:** Automatically sets `first_response_at` on the first transition away from `new`.
- **Visual proof:** [crm-pipeline-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-pipeline-1440.png), [crm-lead-workspace-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-lead-workspace-1440.png), [crm-kanban-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-kanban-1440.png).

## 4. Minor Note

Frontend public forms (`EnquiryForm.tsx`, `PlannerPage.tsx`) already type optional `source`/`idempotencyKey` via [api.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/api.ts); passing explicit page-level `source` strings from each call site is a clean follow-up. Currently the backend falls back intelligently from `type` (`itinerary → planner`, `package → package_page`, `callback → quick_enquiry`, `contact → contact_page`).
