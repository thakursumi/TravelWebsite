# 11 — Payment & Financial Security Verification

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

> [!IMPORTANT]
> **Live Razorpay Status:** **Credentials Pending (`not_configured` by default).** All payment & refund E2E verifications executed in authorized isolated QA mode (`TEST_DRY_RUN=true`) using synthetic quotes/bookings. **Zero** real cards were charged and **zero** live refunds were executed.

---

## 1. Security Controls Verified ([phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json))

| Financial Control | Expected | Actual | Result |
| --- | :---: | :---: | :---: |
| Authoritative server-side quotation totals (`pricing.ts` minor-unit math) | `18000000` (`INR 1,80,000.00`) | `18000000` | **PASS** |
| Portal GET hides `RAZORPAY_KEY_SECRET` (public `keyId` only) | Secret absent | Absent | **PASS** |
| Spoofed client `amountMinor: 100` on `POST /api/portal/bookings/:token/create-order` | Ignored (`17500000` derived from DB) | `17500000` | **PASS** |
| Tampered checkout signature on `/verify-payment` | `401` | `401` | **PASS** |
| Cross-booking order verification (Quote A order sent with Quote B token) | `403` | `403` | **PASS** |
| Duplicate `/verify-payment` replay | Idempotent (`already_credited`) | `already_credited` | **PASS** |
| Verified payment does **not** auto-confirm supplier reservation | `supplier_confirmation_pending` | `paid / supplier_confirmation_pending` | **PASS** |
| Razorpay webhook bad signature | `401` | `401` | **PASS** |
| Razorpay webhook duplicate replay (`x-razorpay-event-id`) | `duplicate: true` | `duplicate: true` | **PASS** |
| Refund RBAC (`travel_consultant` denied) | `403` | `403` | **PASS** |
| Refund exceeding remaining captured balance (`99,999,999`) | `409` | `409` | **PASS** |
| Valid authorized partial refund (`2,500,000` minor units) | `201` | `201` | **PASS** |
| Accepted quotation immutable (revise / decline blocked) | `409 / 409` | `409 / 409` | **PASS** |
| Cancelled booking blocks reopen, offline payment & new order | `409 / 409 / 409` | `409 / 409 / 409` | **PASS** |
| Payment receipt PDF generated in memory (`%PDF-1.4`) | `200`, `application/pdf` | `200`, `application/pdf` | **PASS** |

---

## 2. Production Activation Requirements (Before Live Payments)

1. Provide authorized **Razorpay Test Mode** credentials (`RAZORPAY_KEY_ID=rzp_test_...`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`), set `TEST_DRY_RUN=false`, and execute full real Razorpay Test Checkout + real Webhook verification in staging.
2. Confirm real legal entity name, GST registration / tax rates (default remains `0%` — zero invented GSTIN), refund policy, and cancellation terms with qualified counsel/accountant.
3. Verify HTTPS-only transport and CSP (`https://checkout.razorpay.com`, `https://api.razorpay.com`) on the live production domain.
4. Only after Test Mode passes end-to-end, swap to `rzp_live_` keys with webhook alerts monitored.
