# 11 — WhatsApp Production Readiness

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

- **Code & Webhook Readiness:** **READY** (official Meta WhatsApp Business Cloud API `v21.0`, E.164 normalization, explicit opt-in consent gate, `X-Hub-Signature-256` verification, inbound `STOP` opt-out, `phoneTail.length >= 7` guard, duplicate replay deduplication).
- **Live Integration Readiness:** **`NOT READY` — Meta Business Verification, phone number registration & approved templates pending.**
- **Policy Compliance:** Zero unofficial WhatsApp Web / Baileys / scraping automation is used or recommended.

## Required Owner Actions
1. Complete **Meta Business Manager** verification for the legal travel entity.
2. Create Meta Developer App → add **WhatsApp** product → attach dedicated business phone number + WhatsApp Business Account (WABA).
3. Submit outbound utility/marketing templates for Meta approval (matching template names used in CRM inbox).
4. Set backend env vars: `WHATSAPP_API_VERSION=v21.0`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` (permanent System User token), `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `TEST_DRY_RUN=false`.
5. Configure Meta webhook URL → `https://<api-host>/api/webhooks/meta-whatsapp` (`messages` field subscription) and verify `GET` challenge handshake.
6. Test outbound approved template + inbound `STOP` opt-out strictly with an **owner-owned test number** first.
