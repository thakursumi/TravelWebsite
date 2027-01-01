# 16 — Live Mode Activation Requirements

**Phase:** 12 of 16  
**Template Reference:** [`.env.example`](file:///Users/sumitthakur/Documents/TravelWebsite/.env.example)  
**Warning:** **Do NOT set `rzp_live_*` keys until all Razorpay Test Mode checks pass on staging.**

## 1. Required Environment Variables

| Variable | Test Mode | Live Mode |
| --- | --- | --- |
| `RAZORPAY_KEY_ID` | `rzp_test_...` (Razorpay Dashboard → API Keys) | `rzp_live_...` (post-KYC approval) |
| `RAZORPAY_KEY_SECRET` | Matching Test secret (backend only) | Matching Live secret (backend only) |
| `RAZORPAY_WEBHOOK_SECRET` | High-entropy secret configured on Test webhook | Separate secret configured on Live webhook |
| `TEST_DRY_RUN` | `false` (use real Razorpay Test Mode, not dry-run) | **`false` (mandatory)** |

## 2. Razorpay Dashboard & Legal Prerequisites

1. Complete Razorpay Business KYC, bank settlement verification, and international currency activation if accepting `USD`/`EUR`/`GBP`/`AED`.
2. Register webhook URL `https://<api-host>/api/webhooks/razorpay` subscribed to: `payment.captured`, `payment.failed`, `refund.processed`.
3. Provide verified legal entity name, registered address, cancellation/refund policy copy, and GSTIN (only if issuing formal tax invoices).
4. Execute one end-to-end **Test Mode** checkout (`rzp_test_*`) using Razorpay's official test cards/UPI, verify signature, webhook delivery, PDF receipt, and one test refund before switching to `rzp_live_*`.
5. Host backend on persistent Node + managed Postgres/persistent DB volume with automated daily backups and TLS (`NODE_ENV=production`).
