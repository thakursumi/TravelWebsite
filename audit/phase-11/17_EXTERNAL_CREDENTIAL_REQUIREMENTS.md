# 17 — External Credential Requirements & Remaining Setup

**Phase:** 11 of 16  
**Template Reference:** [`.env.example`](file:///Users/sumitthakur/Documents/TravelWebsite/.env.example)  
**Security Notice:** **No real API keys, phone IDs, account IDs, or secrets are committed or invented.**

## 1. Authorized External Credentials Needed to Go Live

### A. Transactional Email (Choose **one** provider)
| Variable | Provider | Where to Obtain |
| --- | --- | --- |
| `EMAIL_PROVIDER` | `resend` or `brevo` | Choice of authorized account |
| `EMAIL_FROM` | Both | Verified sender address on your domain (e.g. `concierge@mail.your-domain.com`) |
| `EMAIL_REPLY_TO` | Both (optional) | Monitored replies mailbox |
| `RESEND_API_KEY` | Resend | Resend Dashboard → API Keys (sending-scoped) |
| `RESEND_WEBHOOK_SECRET` | Resend | Resend Dashboard → Webhooks (`whsec_...` for `/api/webhooks/resend`) |
| `BREVO_API_KEY` | Brevo | Brevo → SMTP & API → API Keys |
| `BREVO_WEBHOOK_SECRET` | Brevo | Self-generated high-entropy string sent as `X-Brevo-Webhook-Secret` header |

**DNS prerequisites:** Publish provider-specific **SPF**, **DKIM**, **DMARC**, and return-path records on your domain (see [08_EMAIL_DELIVERABILITY_SETUP.md](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/08_EMAIL_DELIVERABILITY_SETUP.md)).

### B. Official Meta WhatsApp Business Cloud API
| Variable | Where to Obtain |
| --- | --- |
| `WHATSAPP_API_VERSION` | Graph API version (default `v21.0`) |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Meta Business Suite → WhatsApp Accounts |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta Developer App → WhatsApp → API Setup |
| `WHATSAPP_ACCESS_TOKEN` | Meta System User permanent token (`whatsapp_business_messaging`) |
| `WHATSAPP_APP_SECRET` | Meta Developer App → Settings → Basic (for `X-Hub-Signature-256`) |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Random high-entropy string matched inside Meta Webhook config |

**Meta prerequisites:** Verified Business Portfolio, approved display name, approved message templates (e.g., `enquiry_ack`), and Callback URL `https://<api-host>/api/webhooks/meta-whatsapp` subscribed to `messages`.

### C. Operational Settings
| Variable | Recommended Production Value |
| --- | --- |
| `TEST_DRY_RUN` | `false` (**must** be `false` in production) |
| `BUSINESS_TIMEZONE` | `Asia/Kolkata` (or business operating timezone) |
| `DISABLE_JOB_RUNNER` | `false` (keep `true` only if running an external worker process) |

## 2. Blocked / Deferred Items Not Claimed Complete

- **Live external inbox email sending & DNS verification** — blocked pending authorized provider account & domain DNS access.
- **Live Meta WhatsApp message delivery** — blocked pending Meta Business verification, WABA, token & approved templates.
- **Inbound email reply sync (IMAP / inbound parse)** — not implemented.
- **Quotations, Bookings, Payments & Workflow E activation** — awaiting upcoming phases (Workflow E locked at `409`).
- **UI polish increments:** Inline staff specialization/availability editor inside `StaffView` (`PATCH /api/admin/staff/:id/crm` API live), task reschedule date-picker button (`PATCH /api/admin/tasks/:id` API live), calendar grid view for tasks, explicit `source` strings from public React call sites (`api.ts` typed).
- **Persistent hosted backend & Postgres migration** — live Vercel site remains a static SPA without connected API until hosted backend + `VITE_API_BASE` cutover.
