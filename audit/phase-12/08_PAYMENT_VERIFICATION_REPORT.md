# 08 — Payment Verification Report

**Phase:** 12 of 16  
**Handlers:** `POST /api/portal/bookings/:token/create-order`, `POST /api/portal/bookings/:token/verify-payment`, `creditVerifiedPaymentTx()` in [portal.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/portal.ts)

## 1. Anti-Tampering & Idempotency Controls

1. **Server-derived order amount:** `create-order` ignores any client-submitted `amountMinor` and calculates the exact payable figure from `payment_schedules` / `bookings.outstanding_minor` (`serverEnforcesDepositAmount: true` — attacker sent `amountMinor: 1`, server charged `40000_00`).
2. **Duplicate order reuse:** Open `status = 'created'` orders for the same booking/schedule/amount are returned with `reused: true` (`duplicateOrderReused: true`).
3. **Cross-booking hijack guard:** `verify-payment` confirms `booking.quotation_id === found.quotation.id` (`403` otherwise).
4. **HMAC-SHA256 verification:** `verifyRazorpayPaymentSignature()` checks `HMAC-SHA256(order_id + "|" + payment_id, key_secret)` using `crypto.timingSafeEqual` (`invalidPaymentSigRejected: true` → `401`).
5. **Live remote capture check:** Outside dry-run mode, `fetchRazorpayPayment()` confirms `remote.order_id === order_id` and `remote.status === 'captured'` before crediting.
6. **Atomic idempotent crediting:** `creditVerifiedPaymentTx` executes inside `BEGIN IMMEDIATE`, checking `already_credited` and validating exact `expected_minor` & `currency` match. Repeated callbacks return `already_credited` without double-crediting (`duplicateVerifyIdempotent: true`).
