# 05 — Customer Approval Workflow

**Phase:** 12 of 16  
**Portal UI:** [QuotationPortalPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/QuotationPortalPage.tsx) (`/q/:token`)  
**API:** `GET/POST /api/portal/quotations/:token*` in [portal.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/portal.ts)

## 1. Secure Tokenized Access Control

- Published tokens are 32-byte `crypto.randomBytes` `base64url` secrets returned **once** upon publish; SQLite stores only the **SHA-256 hash** (`access_token_hash`).
- Invalid/short tokens return `404`; expired or superseded/revoked links (after a `revise` creates `v2`) return **`410 Gone`**.
- Zero customer email/phone PII is placed in URL query strings, and zero provider secrets leak into the JSON response (`noSecretsInPortalPayload: true`).

## 2. Explicit Human Approval Guarantees

| Rule | Status | Evidence |
| --- | :---: | --- |
| Opening `/q/:token` records `viewed`, never `accepted` | **PASS** | `viewDoesNotAutoAccept: true` |
| Wrong/stale version (`v1` when `v2` is active) blocked (`409`) | **PASS** | `wrongVersionAcceptRejected: true` |
| Expired `valid_until` quote blocked (`409`) | **PASS** | Server `isExpired()` check inside `/accept` |
| Consent checkbox + typed signer name required | **PASS** | Zod schema + disabled button in UI |
| Acceptance atomically records `accepted_at`, `accepted_version`, `accepted_name`, creates `booking` (`awaiting_payment`, `supplier_confirmed: 0`), builds payment schedule, converts CRM lead, notifies admins | **PASS** | `customerAcceptedCreatesBooking: true` |
| Decline & Request Revision actions | **Live** | Updates `declined_reason` / `revision_notes`, logs activity/notification |

Visual proof: [portal-review-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/screenshots/portal-review-1440.png) & [portal-paid-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/screenshots/portal-paid-1440.png).
