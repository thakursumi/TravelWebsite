# 06 — Email Provider Integration

**Phase:** 11 of 16  
**Adapter:** `dispatchEmail()` in [providers.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/providers.ts#L139-L237)  
**Dependency impact:** `0` packages added (native Node 20 `fetch`)

## 1. Supported Authorized Providers

| Provider | Env Trigger | Official Endpoint | Idempotency |
| --- | --- | --- | --- |
| **Resend** | `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` + `EMAIL_FROM` | `POST https://api.resend.com/emails` | Passes `Idempotency-Key` header |
| **Brevo** | `EMAIL_PROVIDER=brevo` + `BREVO_API_KEY` + `EMAIL_FROM` | `POST https://api.brevo.com/v3/smtp/email` | SQLite `messages.idempotency_key` UNIQUE guard |
| **Dry-run (QA only)** | `TEST_DRY_RUN=true` | Local simulated record (`provider: 'dry_run'`) | SQLite UNIQUE guard; zero external calls |
| **Unconfigured (Default)** | No provider credentials set | None called | Honestly persists `status = 'skipped_unconfigured'` |

## 2. Honest Integration Status

- **Current repository state:** `not_configured` (no external account, domain, or API key exists in the workspace). **No fake credentials were invented and no paid subscriptions were created.**
- **What is verified:** Template rendering, XSS escaping, consent/suppression gating, idempotency deduplication, persistent `messages` row tracking, `TEST_DRY_RUN=true` execution (`jobQueueExecuted: true`), and Svix webhook signature validation (`resendWebhookDelivered: true`).
- **What remains blocked pending authorized credentials:** Real outbound SMTP/API delivery to an external inbox.

## 3. Consent, Suppression & Transactional Separation

- Checks `customers.email_suppressed_reason` (set automatically on `bounced`/`complained` webhooks) before any provider request → records `suppressed`.
- Checks `marketing_email_opt_in = 1` AND `unsubscribed_email_at IS NULL` whenever `purpose === 'marketing'` → submitting a travel enquiry never satisfies marketing opt-in.
- All credentials stay strictly backend-only; `GET /api/admin/integrations` returns only boolean flags and masked sender domain.
