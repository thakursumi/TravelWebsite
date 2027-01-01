# 10 — Deposit & Balance Tracking Report

**Phase:** 12 of 16  
**Tables:** `bookings` + `payment_schedules` in [revenueSchema.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/revenueSchema.ts)  
**Credit Logic:** `creditVerifiedPaymentTx()` in [portal.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/portal.ts)

## 1. Payment Schedule Model

Upon customer acceptance of a quotation:
- If `deposit_minor > 0` and `balance_minor > 0`, **2 schedule rows** are created atomically:
  1. `Initial deposit` (`expected_minor = deposit_minor`, due `valid_until`)
  2. `Remaining balance` (`expected_minor = balance_minor`, due `travel_start_date`)
- Otherwise a single `Full balance` schedule row equals `total_minor`.

## 2. Balance Integrity & Overpayment Guards

- **Single source of truth:** `outstanding_minor = Math.max(0, total_minor - amount_received_minor)` updates only inside `BEGIN IMMEDIATE` transactions on verified provider callbacks/webhooks or authorized offline recording (`payments:record_offline`).
- **Offline overpayment guard:** `POST /api/admin/payments/offline` rejects `amountMinor > outstanding_minor` with **`409 Conflict`**.
- **Online installment options:** Customer portal supports `Pay next installment` or `Pay full outstanding balance`. Full payments clear open schedules sequentially in `sort_order`.
- **No unconsented auto-debit:** Zero recurring mandate or card-vault storage exists.
- **Verified E2E flow (`phase-12-qa.json`):** `INR 1,00,000.00` total → `40,000.00` deposit (`serverEnforcesDepositAmount: true`, `depositVerified: true`) → `60,000.00` remaining balance (`balanceOrderExact: true`, `rzpWebhookProcessedAndDeduped: true`) → `outstanding_minor: 0`, `payment_status: 'paid'`.
