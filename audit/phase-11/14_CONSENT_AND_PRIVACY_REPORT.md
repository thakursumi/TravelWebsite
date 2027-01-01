# 14 — Consent & Privacy Report

**Phase:** 11 of 16  
**Customer Columns:** [crmSchema.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/crmSchema.ts#L67-L74)  
**Admin UI:** `Customers & Consent` in [AdminOpsModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminOpsModules.tsx)

## 1. Separated Channel Consent Flags

| Flag | Default on Enquiry Submit | Purpose |
| --- | :---: | --- |
| `enquiry_contact_opt_in` | `1` (explicit form consent required) | Strictly enquiry-related consultation follow-up |
| `whatsapp_opt_in` | `1` **only if** `contactPreference === 'WhatsApp'`, else `0` | Transactional WhatsApp updates (cleared on `STOP` or manual toggle) |
| `whatsapp_opt_out_at` | `NULL` | Timestamp of explicit opt-out; overrides `whatsapp_opt_in` |
| `marketing_email_opt_in` | **`0`** | Never inferred from submitting a travel enquiry |
| `marketing_whatsapp_opt_in` | **`0`** | Never inferred from submitting a travel enquiry |
| `unsubscribed_email_at` | `NULL` | Timestamp of marketing email unsubscribe |
| `email_suppressed_reason` | `''` | Populated automatically by verified `bounced` / `complained` webhooks |

## 2. Enforcement Points Verified

- **Enquiry intake (`crmWorkflow.ts`):** `marketingConsentNotInferred: true`, `whatsappOptInFromPref: true`, `noWaOptInWhenEmailChosen: true` in [phase-11-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/results/phase-11-qa.json).
- **WhatsApp send gate (`providers.ts`):** Suppressed send for Rohan Kapoor (`Email` preference → no WA opt-in): `waConsentEnforced: true`.
- **Automatic `STOP` / `UNSUBSCRIBE` webhook (`webhooks.ts`):** Suppressed subsequent WhatsApp send for Asha Verma immediately after verified inbound `STOP`: `stopKeywordOptOutEnforced: true`.
- **Email suppression & marketing gate (`providers.ts`):** Blocks bounced/complained addresses and unconsented marketing sends (`status = 'suppressed'`).
- **Role protection:** Customer records and consent edits require `customers:read` / `customers:write`. Content managers and analysts cannot view customer PII.
- **Data minimization:** Unnecessary identity documents (passports, IDs, children's names) are never collected. Webhook logs omit raw message content.
