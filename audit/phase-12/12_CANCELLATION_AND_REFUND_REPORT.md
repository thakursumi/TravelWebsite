# 12 — Cancellation & Refund Report

**Phase:** 12 of 16  
**API:** `GET/POST /api/admin/refunds` & `applyRefundBalances()` in [revenue.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/revenue.ts#L343-L433)  
**Webhook:** `refund.processed` in [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts#L254-L263)

## 1. Safety & Authorization Controls

- **RBAC restricted:** Only `super_admin` and `admin` hold `refunds:manage`. Consultants, support staff, content managers, and analysts cannot trigger refunds (`403`).
- **Atomic balance reservation (`BEGIN IMMEDIATE`):** Validates `status IN ('captured','partially_refunded')` and `amountMinor <= (received_minor - refunded_minor)` before calling Razorpay; excess refund requests return **`409 Conflict`** (`overRefundBlocked: true`).
- **Idempotency protection:** Optional `idempotencyKey` (`refunds.idempotency_key UNIQUE`) prevents duplicate refunds on retried requests (`partialRefundAndIdempotency: true`).
- **Official Razorpay Refund API:** Calls `POST /v1/payments/{id}/refund` outside dry-run mode; stores `provider_refund_id`, never marks a refund `processed` until provider returns `processed` or `refund.processed` webhook arrives.
- **No fabricated cancellation charges:** `bookings.cancellation_reason` and `cancellation_charges_minor` remain manual operator inputs grounded in real supplier terms.
- **Live refund protection:** Zero live refunds executed during QA (`TEST_DRY_RUN=true`).

Visual proof: [admin-payments-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/screenshots/admin-payments-1440.png) (`RCPT-…` showing `INR 40,000.00` received and `-INR 10,000.00` refunded, pill `Partially Refunded`).
