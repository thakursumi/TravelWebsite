# 10 — Email Production Readiness

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

- **Code & Template Readiness:** **READY** (`Resend` & `Brevo` API adapters + `9` XSS-escaped responsive HTML/text templates + bounce/complaint suppression + Svix `300s` replay protection + Brevo secret header).
- **Live Deliverability Readiness:** **`NOT READY` — Provider account, credentials & domain DNS records pending.**

## Required Owner Actions
1. Choose **Resend** or **Brevo** and verify your sending domain (never send bulk mail from `@gmail.com`).
2. Add the provider's exact DNS **`SPF`**, **`DKIM`**, and **`DMARC`** (`v=DMARC1; p=none; ...` graduating to `quarantine`) records at your domain registrar. *(Zero DNS records invented here.)*
3. Configure backend env vars: `EMAIL_PROVIDER`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `RESEND_API_KEY`+`RESEND_WEBHOOK_SECRET` (or `BREVO_API_KEY`+`BREVO_WEBHOOK_SECRET`), `TEST_DRY_RUN=false`.
4. Register webhook endpoint: `https://<api-host>/api/webhooks/resend` or `/api/webhooks/brevo`.
5. Require signed opaque unsubscribe tokens on `POST /api/newsletter/unsubscribe` before launching marketing broadcasts.
6. Run one staging test send to an **owner-owned inbox** and verify `email.delivered` webhook updates `messages.status` (note: no provider can guarantee inbox placement).
