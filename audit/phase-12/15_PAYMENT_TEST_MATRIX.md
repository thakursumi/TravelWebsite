# 15 — Payment & Revenue Test Matrix

**Phase:** 12 of 16  
**Unit Suite:** [revenue.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenue.test.ts) (`5` tests) + `7` prior suites = **`8` files / `38 / 38` PASS**  
**E2E Proof:** [phase-12-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/results/phase-12-qa.json) (`25 / 25` checks PASS, `0` page errors)

## 1. End-to-End Test Results (Isolated Temp SQLite + `TEST_DRY_RUN=true`)

| Check | Result | Detail |
| --- | :---: | --- |
| `enquiryCreated` | **PASS** | Linked customer & CRM lead |
| `workflowEEnabled` / `workflowETaskCreated` | **PASS** | Unlocked from Phase 11 `409`; auto-created `follow_up_quotation` task |
| `invalidDiscountRejected` | **PASS** | Discount > subtotal → `400` |
| `quotationCreated` | **PASS** | `INR 1,00,000.00` total, `40,000` deposit, `60,000` balance |
| `quotationRevisedToV2` / `oldPortalLinkRevoked` | **PASS** | Snapshot saved, `v1` token returns `410` |
| `unauthorizedPortalRejected` | **PASS** | Bogus token returns `404` |
| `viewDoesNotAutoAccept` / `noSecretsInPortalPayload` | **PASS** | Opening `/q/:token` records `viewed` only |
| `wrongVersionAcceptRejected` | **PASS** | Accepting `v1` when `v2` is active → `409` |
| `customerAcceptedCreatesBooking` | **PASS** | Created `BK-*` (`awaiting_payment`, `supplier_confirmed: 0`) |
| `serverEnforcesDepositAmount` / `duplicateOrderReused` | **PASS** | Ignored tampered `amountMinor: 1`, enforced `40000_00`, reused open order |
| `invalidPaymentSigRejected` | **PASS** | Tampered sig → `401` |
| `depositVerified` / `duplicateVerifyIdempotent` | **PASS** | Deposit credited once; replay returned `already_credited` |
| `supplierGateBlocksPrematureConfirm` | **PASS** | Marking `confirmed` without supplier confirmation → `409` |
| `balanceOrderExact` | **PASS** | Remaining balance order exact `60000_00` |
| `invalidRzpWebhookRejected` / `rzpWebhookProcessedAndDeduped` | **PASS** | Bad HMAC → `401`; valid `payment.captured` credited; replay returned `duplicate: true` |
| `allThreePdfsValid` | **PASS** | Quotation, Booking & Receipt PDFs all valid `%PDF-1.4` + `%%EOF` |
| `overRefundBlocked` / `partialRefundAndIdempotency` | **PASS** | Excess → `409`; partial `10,000` processed; duplicate idemp deduplicated |
| `currencySeparatedNoMixing` | **PASS** | `INR` net `90,000.00` & `USD` `5,000.00` separated |

## 2. Responsive Sweep (`18 / 18` Widths, `0` Overflows)

- **Customer portal `/q/:token` (`10` widths):** `320, 360, 375, 390, 414, 768, 1024, 1280, 1440, 1920px` — **`0` overflows**.
- **Admin console `/admin/quotations` (`8` widths):** `360, 390, 768, 1024, 1280, 1440, 1920, 2560px` — **`0` overflows**.

## 3. Blocked Live Tests

Live Razorpay Checkout modal card entry, real `rzp_test_*` API calls, and live refunds require authorized Razorpay Test Mode credentials (not present in this repo). All crypto, webhook, amount, and idempotency paths were verified via unit tests and `TEST_DRY_RUN=true`.
