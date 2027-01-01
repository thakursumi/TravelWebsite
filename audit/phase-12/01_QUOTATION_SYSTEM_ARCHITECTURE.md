# 01 — Quotation System Architecture

**Phase:** 12 of 16 — Quotation Builder, Bookings, Razorpay Payments & Revenue Operations  
**Project:** Aurelia Journeys  
**Dependencies added:** `0` (native `fetch`, `node:crypto`, `better-sqlite3`, `zod`, pure-TypeScript PDF 1.4 generator)

## 1. End-to-End Business Flow

```mermaid
flowchart LR
  ENQ["CRM Enquiry"] --> QT["Quotation Draft (v1..vN)"]
  QT -->|"Publish (SHA-256 hash stored)"| PORTAL["Secure /q/:token Review Portal"]
  PORTAL -->|"Explicit customer acceptance"| BK["Booking (awaiting_payment)"]
  BK -->|"Server-derived order amount"| ORD["Razorpay / Dry-Run Order"]
  ORD --> VER["HMAC-SHA256 Verify + Webhook"]
  VER --> BAL["Atomic Schedule & Balance Credit"]
  BAL --> SUP["Supplier Confirmation Gate"]
  SUP --> CONF["Confirmed Booking Summary"]
```

## 2. Database Schema (`revenueSchema.ts`)

Loaded idempotently via `initRevenueSchema(db)` in [db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts#L214-L217), defined in [revenueSchema.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/revenueSchema.ts):

- **6 financial tables:** `quotations`, `quotation_versions`, `bookings`, `payment_schedules`, `payments`, `refunds`.
- **9 indexes:** covering status/created, enquiry refs, SHA-256 token hash lookups, booking status/payment status, schedules, orders, and refunds.
- **Integer minor-unit storage:** Every money column stores integer paise/cents (`*_minor`) paired with explicit ISO currency code (`INR`, `USD`, `EUR`, `GBP`, `AED`). Zero floating-point math is used.
- **Workflow E unlocked:** Updated `automation_workflows.quotation_followup_task` description and removed the Phase 11 `409` lock so publishing a quotation creates a real follow-up task when enabled.

## 3. Code Architecture Map

| Module | File | Responsibility |
| --- | --- | --- |
| Pricing Engine | [pricing.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/pricing.ts) | Pure server-side integer minor-unit calculations & validation. |
| Razorpay Adapter | [razorpay.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/razorpay.ts) | Orders, fetch payment, refunds, HMAC-SHA256 verification, dry-run mode. |
| PDF Generator | [revenuePdf.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenuePdf.ts) | Pure-TS binary PDF 1.4 generator for Quotations, Receipts & Bookings. |
| Admin Revenue Router | [revenue.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/revenue.ts) | `/api/admin/quotations*`, `/bookings*`, `/payments*`, `/refunds*`, `/revenue/analytics`. |
| Customer Portal API | [portal.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/portal.ts) | `/api/portal/quotations/:token*`, `/api/portal/bookings/:token/*`. |
| Razorpay Webhook | [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts#L220-L270) | `POST /api/webhooks/razorpay` (HMAC raw body + replay dedupe). |
| Admin Revenue UI | [AdminRevenueModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminRevenueModules.tsx) | `QuotationsView`, `BookingsView`, `PaymentsView`, `RevenueView`. |
| Customer Portal UI | [QuotationPortalPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/QuotationPortalPage.tsx) | Branded `/q/:token` review, PDF download, approval, and checkout page. |
| RBAC Matrix | [rbac.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/auth/rbac.ts) | Expanded to `33` granular permissions across `6` roles. |
