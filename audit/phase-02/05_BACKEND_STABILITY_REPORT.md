# Phase 02 — 05 Backend Stability Report

**Modified Files:** [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts), [server/src/database/db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts), [server/src/database/enquiries.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/enquiries.ts), [server/src/validation/enquiry.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/validation/enquiry.ts), [src/lib/api.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/api.ts).

| Defect | Before | After | Evidence (`phase-02-verification.json`) |
| --- | --- | --- | --- |
| `GET /api/health` | Hardcoded `{ status: 'ok' }` | Runs `SELECT 1` DB check; returns `503` if DB unavailable | `200 {"status":"ok","service":"aurelia-enquiries","database":"connected"}` |
| Malformed JSON body | `500 Internal Server Error` | `400 {"error":"Invalid JSON request body."}` | **PASS** (`400`) |
| Payload > 32 KB | `500 Internal Server Error` | `413 {"error":"Request payload is too large..."}` | **PASS** (`413`) |
| Past `travelDate` (`2020-01`) | `201 Created` | `400` with `fields.travelDate` message (shared `isValidFutureMonth()`) | **PASS** (`400`) |
| Dash-only phone (`-------`) | Allowed by regex | `400` via `isValidPhone()` requiring 7–15 actual digits | **PASS** (`400`) |
| 17–18 destinations in planner | `400` (`max(16)`) | `201 Created` (`max(30)`) | **PASS** (`201`) |
| Honeypot `website` filled | `400` leaking `fields.website` | Generic `400 {"error":"Unable to submit this request."}` (zero field leak; dead code removed) | **PASS** (`400`, `fields: undefined`) |
| DB reference ID & collision | `Math.random()` 5-char, uncaught collision | `crypto.randomBytes(4)` 8-char hex + 3-attempt retry loop | `AJ-270101-8AA3A94A` |
| Exposed autoincrement `id` | Returned `id: 1` | Omitted (`{ received: true, referenceNumber }`) | `id: undefined` |
| `itinerary` error shape | `flatten()` vs `.fieldErrors` | Unified `{ error, fields: Record<string,string[]> }` | Verified |
| Reverse proxy IP rate limit | `trust proxy` unset | Configurable `TRUST_PROXY` env var | Verified (`TRUST_PROXY=1`) |
| Observability & shutdown | Silent catch blocks, no shutdown | `X-Request-Id`, structured JSON error logs (no PII), `SIGTERM`/`SIGINT` WAL checkpoint + `db.close()` | Verified |
| Frontend fetch timeout / offline | Unbounded `fetch()` | `AbortController` 12s timeout + clear offline & unconfigured-preview messages | Verified in `src/lib/api.ts` |

**Unchanged Scope (Later Phases):** Full PostgreSQL migration, deployed cloud API, email/WhatsApp delivery, newsletter persistence, CRM, CMS, bookings, and payments remain scheduled for Phases 07–12.
