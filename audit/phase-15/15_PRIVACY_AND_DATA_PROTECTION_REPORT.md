# 15 — Privacy & Customer Data Protection Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

> [!WARNING]
> **Legal Review Required:** Aurelia Journeys is currently presented as a demonstration brand without a verified legal entity name, registered address, grievance officer, GSTIN, or finalized privacy/cancellation policy. Qualified legal counsel must approve final Privacy Policy, Terms & Conditions, Cancellation/Refund Policy, and DPDP Act (India) / GDPR notices prior to accepting real customer data or live payments.

---

## 1. Data Collection Inventory & Minimization Audit

| Surface | Fields Collected | Storage Location | Publicly Readable? | Notes |
| --- | --- | --- | :---: | --- |
| Contact / Quick / Package Enquiry (`EnquiryForm.tsx`) | Full name, email, phone, travel preferences, free-text message, contact preference, consent flag | SQLite `enquiries` + `customers` | **No** | Protected by `requireAuth` + `enquiries:read` / `customers:read` |
| Trip Planner (`/plan-your-trip`) | Destinations, dates/flexibility, travelers, preferences, budget, notes, contact info, explicit consent | Draft in browser `localStorage` (PII-free v2 key!); submission in SQLite | **No** | Phase 08 stripped PII from `localStorage` drafts; cleared on submit/start-over |
| Wishlist (`Shared.tsx`) | Saved destination/package slug IDs only | Browser `localStorage` (`aurelia-wishlist`) | Local device only | Zero PII |
| Newsletter (`Footer.tsx`) | Email + explicit consent checkbox + timestamp + hashed unsubscribe token | SQLite `newsletter_subscriptions` | **No** | Protected by `newsletter:read` |
| Private Quotation Portal (`/q/:token`) | Quotation summary, acceptance name + explicit consent boolean | SQLite `quotations` + `bookings` | **Token-gated only** | 256-bit opaque token stored as SHA-256 hash; expiring & revocable; `X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store` |
| Payments & Refunds | Razorpay `order_id`, `payment_id`, minor-unit totals, method label, offline note | SQLite `payments` + `refunds` | **No** | **Zero** raw card PAN, CVV, expiry, or UPI PIN ever touches Aurelia servers |
| Analytics | None active | N/A | N/A | Zero third-party tracking scripts or PII URL beacons |

---

## 2. Consent, Suppression & Opt-Out Controls

| Control | Implementation | Verification |
| --- | --- | --- |
| Enquiry contact consent | Zod `consentGiven: true` enforced server-side | Verified in API + Phase 08/11 tests |
| Marketing opt-in never inferred | `resolveOrCreateCustomer()` sets `marketing_email_opt_in = 0`, `marketing_whatsapp_opt_in = 0` strictly | [crmWorkflow.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/crmWorkflow.ts) |
| WhatsApp `STOP` opt-out | Inbound webhook matches `/^(stop\|unsubscribe\|opt\s*out)$/i` → clears opt-ins & sets `whatsapp_opt_out_at` | **Verified live** in Phase 15 QA (`customers.whatsapp_opt_in = 0`) |
| Email bounce / complaint suppression | Resend/Brevo webhook sets `email_suppressed_reason` → blocks future sends in `dispatchEmail()` | [webhooks.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/webhooks.ts) & [providers.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/providers.ts) |
| Newsletter unsubscribe | `POST /api/newsletter/unsubscribe` (supports optional token check) | Note: require signed unsubscribe token before production bulk mailings |

---

## 3. Data Exposure, Logging & Document Protection

- **Server error logs** (`logServerError` in [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts)) emit `{ level, context, requestId, message, time }` — zero request bodies, passwords, session tokens, or Authorization headers logged.
- **No PII in URLs:** Forms submit exclusively via `POST` JSON bodies; query strings carry only catalog filter IDs (`destination`, `style`, `region`, `budget`, `duration`, `month`).
- **Private PDFs:** Quotation PDFs, booking confirmations, and payment receipts are generated on-demand in memory (`Buffer`) behind either authenticated `/api/admin/*` RBAC or hashed `/api/portal/quotations/:token/pdf` links — never saved into `public/`.
- **Cache-Control:** `no-store` applied to `/api/auth`, `/api/admin`, `/api/portal`, `/api/webhooks`, `/admin`, `/admin/*`, and `/q/*` in both [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) and [vercel.json](file:///Users/sumitthakur/Documents/TravelWebsite/vercel.json).

---

## 4. Open Privacy Gaps Before Real-Customer Launch

1. **Formal Privacy Notice & Data Retention Policy:** Replace demonstration copy on [Pages.tsx `PrivacyPage`](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx) with counsel-approved legal disclosures (data controller identity, retention schedule, deletion/access request workflow, cookie notice, DPDP/GDPR rights).
2. **Automated Retention / Deletion Jobs:** Add scheduled purge/anonymization for expired sessions, stale audit logs (per legal retention window), and customer erasure requests (`DSAR`).
3. **Database Encryption at Rest & Managed Backups:** Production host must replace local SQLite file with encrypted managed PostgreSQL (or encrypted persistent volume with automated point-in-time backups and tested restores).
4. **Hardened Newsletter Unsubscribe:** Currently `POST /api/newsletter/unsubscribe` accepts `{ email }` without mandatory token; make signed token mandatory before launching real email campaigns to prevent malicious third-party unsubscribes.
5. **Cancellation & Refund Policy Page:** Add a dedicated counsel-reviewed `/terms` and `/cancellation-policy` linked from Checkout and Quotation Acceptance screens.
