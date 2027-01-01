# 14 — Financial Security Report

**Phase:** 12 of 16  
**Permissions Matrix:** [rbac.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/auth/rbac.ts) (`33` permissions × `6` roles)

## 1. Financial RBAC Additions

| Permission | `super_admin` | `admin` | `travel_consultant` | `content_manager` | `support_staff` | `analyst` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| `quotations:read` / `write` | Yes | Yes | Yes | — | — | — |
| `bookings:read` | Yes | Yes | Yes | — | Yes | — |
| `bookings:write` | Yes | Yes | Yes | — | — | — |
| `payments:read` | Yes | Yes | Yes | — | — | — |
| `payments:record_offline` | Yes | Yes | — | — | — | — |
| `refunds:manage` | Yes | Yes | — | — | — | — |
| `revenue:read` | Yes | Yes | — | — | — | Yes |

## 2. Core Controls Verified

- **Zero raw card storage:** Official Razorpay Checkout hosts all card/UPI entry externally.
- **Zero secret exposure:** `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` stay strictly server-side; `/api/portal/*` returns only public `keyId` (`noSecretsInPortalPayload: true`).
- **CSP tightened:** Added strictly `https://checkout.razorpay.com` (`scriptSrc`, `frameSrc`) and `https://api.razorpay.com` (`connectSrc`, `frameSrc`).
- **Token hashing & revocation:** Portal links are 32-byte `base64url` secrets stored only as SHA-256 hashes; revisions revoke prior tokens (`410 Gone`).
- **No amount tampering / hijacking:** Server recomputes quote totals, order amounts, and cross-checks `quotation_id` on verify.
- **Double-credit & double-refund prevention:** `BEGIN IMMEDIATE` transactions + UNIQUE `provider_order_id`, `provider_payment_id`, `provider_refund_id`, `webhook_events.external_event_id`, and `refunds.idempotency_key`.
- **Financial audit trail:** Quotation creation, revision, publish, booking updates, offline payments, and refunds all write to `audit_logs`.
