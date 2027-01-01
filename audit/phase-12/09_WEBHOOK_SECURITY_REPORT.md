# 09 — Razorpay Webhook Security Report

**Phase:** 12 of 16  
**Endpoint:** `POST /api/webhooks/razorpay` in [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts#L220-L270)

## 1. Cryptographic Verification & Replay Defense

- **Raw body HMAC-SHA256:** Verifies `X-Razorpay-Signature` against the exact original request byte buffer captured by `express.json({ verify })` using `RAZORPAY_WEBHOOK_SECRET` and `timingSafeEqual`.
- **Missing secret guard:** Returns `503 Service Unavailable` if `RAZORPAY_WEBHOOK_SECRET` is unset.
- **Invalid signature guard:** Returns `401 Unauthorized` (`invalidRzpWebhookRejected: true` in QA).
- **Duplicate event prevention:** Stores `X-Razorpay-Event-Id` (or deterministic fallback) in `webhook_events.external_event_id UNIQUE`. Replayed webhooks return `200 { received: true, duplicate: true }` with zero double-crediting (`rzpWebhookProcessedAndDeduped: true`).

## 2. Handled Documented Events

| Event | Server Action |
| --- | --- |
| `payment.captured` | Calls idempotent `creditVerifiedPaymentTx()` to credit balance and mark receipt. |
| `payment.failed` | Marks open `created` payment row `failed` with provider error description. |
| `refund.processed` | Marks refund `processed` and updates `payments` & `bookings` refunded totals (skipped if already `processed`). |

Zero secrets or raw payment card payloads are logged.
