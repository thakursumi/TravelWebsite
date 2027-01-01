# 09 — Razorpay Production Readiness

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

- **Code & Security Readiness:** **READY** ([razorpay.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/razorpay.ts), [portal.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/portal.ts), [revenue.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/revenue.ts), [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts)).
- **Live Account / Key Readiness:** **`NOT READY` — External credentials & KYB pending.**

## Verified Controls (Dry-Run QA, Phase 15)
- Authoritative minor-unit server pricing (`amountMinor: 100` client spoof ignored → `17500000`).
- HMAC-SHA256 payment & webhook signature verification (tampered → `401`).
- Cross-booking order verification blocked (`403`).
- Duplicate callback & duplicate `x-razorpay-event-id` webhook idempotent (`already_credited` / `duplicate: true`).
- Payment received leaves booking at `supplier_confirmation_pending` (never fakes supplier confirmation).
- Refund RBAC (`travel_consultant` → `403`), over-balance limit (`409`), cancelled booking locks (`409`), and pure-TS receipt PDF (`%PDF-1.4`).
- CSP in `vercel.json` & `server/src/index.ts` permits `https://checkout.razorpay.com` and `https://api.razorpay.com`.

## Owner Activation Sequence (Zero Live Charges Before Verification)
1. Complete Razorpay business KYC/KYB onboarding; generate **Test Mode** keys (`rzp_test_...`).
2. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` and `TEST_DRY_RUN=false` on backend host.
3. Configure Razorpay webhook URL → `https://<api-host>/api/webhooks/razorpay` for `payment.captured`, `payment.failed`, `refund.processed`.
4. Run one end-to-end **Test Mode** checkout using Razorpay test card + verify receipt PDF + test partial refund.
5. Confirm legal entity name, GST/tax setup (code defaults to `0%`), and cancellation/refund policy with counsel before swapping to `rzp_live_`.
