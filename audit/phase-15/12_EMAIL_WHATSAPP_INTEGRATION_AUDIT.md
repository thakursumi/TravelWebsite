# 12 — Email & WhatsApp Integration Audit

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

> [!IMPORTANT]
> **Live Provider Status:** **Configuration & Approval Pending.** No real `RESEND_API_KEY`, `BREVO_API_KEY`, or Meta `WHATSAPP_*` credentials exist in this environment. Zero real unsolicited emails or WhatsApp messages were sent during Phase 15 testing.

---

## 1. Component Readiness Matrix

| Capability | Provider / Implementation | Status | Evidence / Notes |
| --- | --- | :---: | --- |
| Transactional Email Adapter | [providers.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/providers.ts) (`Resend` / `Brevo` API) | **Implemented — Credentials Pending** | Returns `skipped_unconfigured` honestly when env vars absent; `TEST_DRY_RUN=true` used only in isolated QA. |
| XSS-Escaped Email Templates | [emailTemplates.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/emailTemplates.ts) (`9` templates) | **Verified** | All interpolated variables HTML-escaped; sandboxed preview tested in Phase 11 (`<script>` escaped). |
| Official Meta WhatsApp Cloud API | [providers.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/providers.ts) (`graph.facebook.com/v21.0`) | **Implemented — Meta Approval Pending** | Zero unofficial WhatsApp Web automation. Requires Business Verification, Phone Number ID, System User token & Meta-approved templates. |
| E.164 Validation & Consent Gate | `normalizeE164()` + `customers` consent flags | **Verified** | Invalid numbers fail cleanly; missing opt-in or `whatsapp_opt_out_at` blocks dispatch (`suppressed`). |
| Email Bounce / Complaint Suppression | `webhooks.ts` (`resend` Svix / `brevo`) | **Implemented & Verified** | Sets `customers.email_suppressed_reason` and blocks subsequent dispatches in `dispatchEmail()`. |
| WhatsApp `STOP` Opt-Out | [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts) | **Verified (Phase 15 QA + Hardened)** | Phase 15 hardened `phoneTail.length >= 7` check so short/malformed numbers never match arbitrary customers. |
| Webhook Authenticity | Meta `X-Hub-Signature-256` HMAC, Resend Svix (`300s` replay window), Brevo `x-brevo-webhook-secret` | **Verified** | Invalid signatures rejected with HTTP **`401`**; valid duplicate replays deduplicated via `webhook_events.external_event_id UNIQUE`. |
| Retry & Background Queue | [jobRunner.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/jobRunner.ts) | **Verified** | Persistent SQLite queue, stale job reclaim, exponential backoff, overdue task scanner. |
| Enquiry Isolation | [crmWorkflow.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/crmWorkflow.ts) | **Verified** | Enquiry persistence (`201`) **never** depends on email/WhatsApp delivery succeeding. |
| `no-store` Cache Header on Webhooks | [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) | **Hardened in Phase 15** | Added `noStore` middleware to `/api/webhooks`. |

---

## 2. External Production Checklist (Owner Action Required)

1. **Email Deliverability:** Create Resend or Brevo account → verify sending domain → configure DNS **`SPF`**, **`DKIM`**, and **`DMARC`** records → set `EMAIL_PROVIDER`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, API key, and webhook secret.
2. **Meta WhatsApp Cloud API:** Complete Meta Business Verification → register dedicated phone number → submit templates for approval (e.g., `enquiry_acknowledgement`, `quotation_ready`) → configure `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN` and point Meta webhook URL to `https://<api-host>/api/webhooks/meta-whatsapp`.
3. **Staging Smoke Test:** Send to **owner-owned test inbox / phone only** with `TEST_DRY_RUN=false` before enabling customer sends.
