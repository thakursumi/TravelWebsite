# 10 — Privacy and Security Report

## 1. Phase 08 Privacy & Security Upgrades

- **Eliminated persistent PII in `localStorage`:** `serializePlannerDraft()` strips `fullName`, `email`, `phone`, `consent`, and `whatsapp` before persistence (`DRAFT_VERSION = 2`). Verified in Playwright `task-705` (`noPiiInLocalDraft: true`).
- **Legacy v1 draft migration:** Strips any previously stored PII fields immediately upon load.
- **Draft TTL (`14 days`) & explicit delete:** Expired drafts wipe automatically; users can wipe at any time via `Start over & clear draft`.
- **No PII in URLs:** Contact details never appear in query strings. Only canonical `destination` or `package` identifiers are read from URLs, and invalid `?package=` slugs are cleared before submitting to the API.
- **Separate consent vs WhatsApp opt-in:** Privacy consent is required separately; WhatsApp follow-up permission is strictly optional; zero marketing consent is forced.
- **Data minimization:** Does not collect passport numbers, IDs, children's names, medical diagnoses, or payment details.
- **Preserved Phase 02 server protections:** Strict Helmet CSP, `Permissions-Policy`, `strict-origin-when-cross-origin`, `32kb` JSON cap, Zod validation, `8 req / 15 min` rate limiting, silent honeypot rejection, CSPRNG `AJ-*` references, no public read endpoint for enquiries.

## 2. Pending Security Controls (Phase 09+)

- Production cloud DB encryption at rest, automated backups, and PII retention/deletion cron.
- Admin authentication (MFA/RBAC) before exposing any enquiry read/management API.
- Server-side bot defense (e.g., Turnstile/hCaptcha only if authorized by owner) and outbound email SPF/DKIM/DMARC.
- `20` npm audit advisories (`4` critical dev, `3` high, `13` moderate) remain open for approved major upgrades.
