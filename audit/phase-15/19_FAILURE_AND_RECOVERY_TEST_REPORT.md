# 19 — Failure & Recovery Test Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

Controlled failure scenarios were tested across Phases 11–15 strictly in isolated local environments without touching live production infrastructure.

---

## 1. Failure & Recovery Matrix

| Failure Scenario | Expected Behaviour | Actual Evidence | Result |
| --- | --- | --- | :---: |
| Backend unavailable / aborted enquiry (`fetch` abort) | Clear error UI; **no** fake confirmation | Phase 14 verified `enquiryAbortThrowsError: true`, `offlineFallbackNoFakeSuccess: true` | **PASS** |
| Invalid / non-existent package slug | HTTP `404` (API) / soft-404 UI (`noindex`) | API `404`; Chromium `/does-not-exist-404` → `noindex, nofollow` | **PASS** |
| Unpublished / draft destination requested publicly | HTTP `404` (never leaks draft) | Workflow D: `404` draft → `200` published → `404` archived | **PASS** |
| Revoked quotation portal link (post-revision v1→v2) | HTTP `410 Gone` with explanation | `GET /api/portal/quotations/:tok1` → **`410`** | **PASS** |
| Invalid / tampered payment signature | HTTP `401`; booking remains unpaid | `401` | **PASS** |
| Cross-booking payment verification attempt | HTTP `403`; zero cross-crediting | `403` | **PASS** |
| Duplicate payment verification callback | Idempotent (`already_credited`); single ledger entry | `already_credited`, `payments: 1` | **PASS** |
| Invalid webhook signatures (Meta, Resend, Brevo, Razorpay) | HTTP `401`; zero DB side effects | `401 / 401 / 401 / 401` | **PASS** |
| Duplicate valid webhooks (Meta & Razorpay) | Ignored cleanly via `UNIQUE(external_event_id)` | `duplicates: 1` / `duplicate: true` | **PASS** |
| Invalid refund (> remaining captured balance) | HTTP `409`; balance unchanged | `409` | **PASS** |
| Disabled staff session replay / re-login | HTTP `401`; sessions revoked immediately | `401 / 401` | **PASS** |
| Final active `super_admin` self-disable | HTTP `409` lockout prevention | `409` | **PASS** |
| Malformed JSON body / oversized `70 KB` body | HTTP `400` / `413`; zero stack traces | `400` / `413` | **PASS** |
| Non-existent task `assignedToUserId: 999999` | HTTP `400` validation error (no FK `500`) | `400` (fixed in Phase 15) | **PASS** |
| Missing/unconfigured email or WhatsApp provider | `skipped_unconfigured`; enquiry still returns `201` | Verified Phases 11 & 15 | **PASS** |
| Missing image load failure (`<Image />`) | Graceful fallback icon (`/icons/favicon.svg`) | Implemented in [Shared.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx) | **PASS** |
| Background job failure & stale lock | Exponential backoff + retry/cancel controls | Verified Phase 11 (`crm.test.ts` + job runner) | **PASS** |
| React render exception | Luxury `ErrorBoundary` fallback + recovery | Phase 02 (`ErrorBoundary.tsx`) | **PASS** |
| Database unavailable (`/api/health`) | HTTP `503` `{ status: 'degraded', database: 'unavailable' }` | Code verified in [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) — live DB-disconnect drill **unexecuted** | **Code Ready** |
| Real Razorpay / Meta / Resend upstream `5xx` timeout | `502` + failed status logged + admin notification | Code verified; live provider chaos drill **blocked** (creds absent) | **Blocked (creds)** |
