# 09 — WhatsApp Business API Setup

**Phase:** 11 of 16  
**Adapter:** `dispatchWhatsAppTemplate()` in [providers.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/providers.ts#L239-L315)  
**Webhook:** [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts#L91-L185)  
**Policy:** Official Meta WhatsApp Cloud API (`graph.facebook.com/{apiVersion}/{phoneNumberId}/messages`) **only**. Zero unofficial WhatsApp Web automation, zero invented IDs or tokens.

## 1. Honest Integration Status

**`not_configured` (awaiting Meta Business verification, WABA, phone number, approved templates, and access token).**

When unconfigured, outbound attempts honestly record `status = 'skipped_unconfigured'` in `messages` without pretending delivery succeeded.

## 2. Required Authorized Resources to Activate

1. **Meta Business Portfolio** (verified business entity).
2. **WhatsApp Business Account (WABA)** with an approved display name and dedicated business phone number.
3. **Meta Developer App** with WhatsApp product enabled (`WHATSAPP_APP_SECRET` for `X-Hub-Signature-256` webhook validation).
4. **System User Permanent Access Token** scoped strictly to `whatsapp_business_messaging` and `whatsapp_business_management`.
5. **Pre-approved Message Templates** in Meta Business Manager (e.g., `enquiry_ack` matching the template name & parameter count passed to `dispatchWhatsAppTemplate`).
6. **Webhook Subscription:** Point Meta Callback URL to `https://<api-host>/api/webhooks/meta-whatsapp`, verify using `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, and subscribe to `messages`.

## 3. Built-In Compliance & Safeguards Verified

- **Strict E.164 normalization:** Rejects invalid phone numbers before calling Graph API (`normalizeE164`).
- **Consent & opt-out gating:** Blocks sends (`status = 'suppressed'`) when `whatsapp_opt_in = 0` OR `whatsapp_opt_out_at IS NOT NULL` (`waConsentEnforced: true`).
- **Promotional separation:** `purpose === 'marketing'` additionally requires `marketing_whatsapp_opt_in = 1`.
- **Automatic `STOP` / `UNSUBSCRIBE` handling:** Verified inbound webhooks matching `STOP`, `UNSUBSCRIBE`, or `OPT OUT` immediately clear opt-in flags and stamp `whatsapp_opt_out_at` (`stopKeywordOptOutEnforced: true`).
- **Authentic dry-run verification:** `waDryRunSent: true`, `waWebhookChallengePass: true`, `validMetaStatusWebhook: true`, `inboundWaCaptured: true` in [phase-11-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/results/phase-11-qa.json).
