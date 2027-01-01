# 02 — Quotation Builder Report

**Phase:** 12 of 16  
**Component:** `QuotationsView` in [AdminRevenueModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminRevenueModules.tsx)  
**API:** `GET/POST /api/admin/quotations`, `POST /api/admin/quotations/:id/revise`, `POST /api/admin/quotations/:id/publish`, `GET /api/admin/quotations/:id/pdf`

## 1. Implemented Capabilities

- **Enquiry-linked creation:** Select any CRM enquiry from dropdown to pre-fill destination and proposal title without re-typing customer details (`customer_id` resolved automatically from `enquiries`).
- **Currency & pricing fields:** Supports `INR`, `USD`, `EUR`, `GBP`, `AED`; group/per-person line items (`POST` accepts up to `40` categorized line items across `10` categories & `5` pricing bases); discount; explicit optional tax label + % (default `0%`, zero invented GST); deposit schedule; validity date; terms.
- **Version management (`quotation_versions`):** Revising a quotation via `POST /api/admin/quotations/:id/revise` snapshots the previous version immutably, increments `version`, marks status `revised`, and **revokes** any previously issued customer portal link (`access_token_revoked_at`).
- **One-time publish link:** `POST /api/admin/quotations/:id/publish` generates a 32-byte `base64url` opaque token, stores **only its SHA-256 hash**, transitions CRM lead to `quotation_sent`, records `quotation_sent` activity, and triggers **Workflow E** follow-up task creation when enabled.

## 2. Visual & E2E Proof

- [admin-quotations-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/screenshots/admin-quotations-1440.png) shows `QT-270101-567C27 (v2, Accepted, INR 1,00,000.00)` and standalone `USD 5,000.00` draft.
- `phase-12-qa.json`: `quotationCreated`, `quotationRevisedToV2`, `oldPortalLinkRevoked`, `workflowEEnabled`, `workflowETaskCreated` all **PASS**.

## 3. Honest Builder Scope Note

The `POST /api/admin/quotations` API supports full multi-line-item arrays, multi-day customized itineraries, accommodations, transportation, experiences, inclusions, and exclusions. The current slide-over UI drawer provides a streamlined single-primary-item form (plus source enquiry linking, discount, optional tax, deposit, validity, terms); expanding the drawer UI to add/reorder multiple line items and edit full multi-day itinerary blocks inline is a clean next UX increment.
