# 10 — Webhook Security Report

**Phase:** 11 of 16  
**Router:** [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts)  
**Raw Body Capture:** `express.json({ verify })` scoped to `/api/webhooks/` in [index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts#L78-L87)

## 1. Endpoints & Cryptographic Verification

| Endpoint | Method | Authentication Mechanism | Missing Secret Behavior | Invalid Signature |
| --- | --- | --- | :---: | :---: |
| `/api/webhooks/meta-whatsapp` | `GET` | `hub.verify_token` compared via `timingSafeEqual` | `503` | `403` |
| `/api/webhooks/meta-whatsapp` | `POST` | HMAC-SHA256 `X-Hub-Signature-256` over raw request bytes (`WHATSAPP_APP_SECRET`) via `timingSafeEqual` | `503` | `401` |
| `/api/webhooks/resend` | `POST` | Svix HMAC-SHA256 (`svix-id`, `svix-timestamp`, `svix-signature`, `RESEND_WEBHOOK_SECRET`) with `300s` replay window | `503` | `401` |
| `/api/webhooks/brevo` | `POST` | Shared secret header `X-Brevo-Webhook-Secret` (`BREVO_WEBHOOK_SECRET`) via `timingSafeEqual` | `503` | `401` |

## 2. Replay, Duplicate & Out-of-Order Protections

- **Duplicate prevention:** Every webhook writes a unique `external_event_id` into `webhook_events` (`UNIQUE` constraint). Replayed events return `200` with `duplicates: 1` / `duplicate: true` and make **zero** state changes (`validMetaStatusWebhook: true`).
- **Monotonic delivery status progression:** `STATUS_RANK` (`queued:1 < sent:2 < delivered:3 < read:4 < complained:5`) ensures an out-of-order delayed `sent` or `delivered` callback **never** downgrades a message already marked `read` or `bounced`.
- **Automatic suppression:** Verified `bounced` / `complained` email webhooks set `customers.email_suppressed_reason`. Verified `STOP` / `UNSUBSCRIBE` / `OPT OUT` WhatsApp inbound messages immediately opt the customer out.
- **Data minimization:** `webhook_events.payload_summary_json` stores only `{ id, status }` or `{ id, type }` — never raw message bodies, secrets, or unnecessary PII.
- **No secret leakage:** `GET /api/admin/integrations` exposes only boolean `*Configured` flags (`noSecretsLeaked: true`).

## 3. Verified Security Checks

- Unit tests ([crm.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/crm.test.ts#L38-L62)): Valid/tampered Meta HMAC + valid/expired (>5m)/invalid Svix HMAC all **PASS**.
- E2E QA ([phase-11-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/results/phase-11-qa.json)): `waWebhookChallengePass: true`, `invalidWebhookRejected: true` (`401`), `validMetaStatusWebhook: true`, `inboundWaCaptured: true`, `resendWebhookDelivered: true`.
