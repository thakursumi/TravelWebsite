# 11 — Payment & Booking Documents Report

**Phase:** 12 of 16  
**Generator:** [revenuePdf.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenuePdf.ts)

## 1. Generated Binary PDF 1.4 Documents

| Document | Endpoint | Auth / Access | Honest Labeling |
| --- | --- | --- | --- |
| **Quotation Proposal** | `/api/admin/quotations/:id/pdf`, `/api/portal/quotations/:token/pdf` | RBAC `quotations:read` or active opaque token | *"Personalized proposal subject to final supplier availability."* |
| **Payment Receipt / Acknowledgement** | `/api/admin/payments/:id/receipt.pdf` | RBAC `payments:read` | Distinguishes `PAYMENT RECEIPT` (`is_verified = 1`) from `OFFLINE PAYMENT ACKNOWLEDGEMENT` (`is_verified = 0`). States *"not a GST invoice."* |
| **Booking Summary** | `/api/admin/bookings/:id/pdf` | RBAC `bookings:read` | Prints `PROVISIONAL BOOKING - SUPPLIER CONFIRMATION PENDING` unless both `booking_status === 'confirmed'` and `supplier_confirmed === 1`. |

## 2. Tax Invoice Policy

Formal GST/tax invoices are **intentionally not generated yet** because verified business tax registration details (legal entity name, GSTIN, state code, place-of-supply rules) have not been provided. No GSTIN or tax rate is fabricated.

## 3. Verification

All three document types passed binary validation (`allThreePdfsValid: true` in [phase-12-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/results/phase-12-qa.json) + unit assertions in [revenue.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenue.test.ts)).
