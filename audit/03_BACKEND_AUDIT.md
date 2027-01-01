# 03 — Backend & API Audit

**Scope:** [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts), [server/src/database/db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts), [server/src/database/enquiries.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/enquiries.ts), [server/src/validation/enquiry.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/validation/enquiry.ts), [src/lib/api.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/api.ts)  
**Test Environment:** Isolated Express process (`NODE_ENV=production`, `PORT=3099`, `DB_PATH=/tmp/aurelia-audit-api.sqlite`, `CORS_ORIGIN=https://allowed.example`). Production SQLite file `server/data/aurelia.sqlite` was inspected read-only (`enquiries: 0`, `itinerary_requests: 0`).

---

## 1. Does a Real Backend Exist?

**Yes, locally — No, on the static Vercel deployment.**
- A 4-file Express + `better-sqlite3` API exists in `server/src/` for **enquiry and itinerary-request ingestion only**.
- It is **not deployed** as Vercel serverless functions (no `api/` folder, no `vercel.json`), and `src/lib/api.ts` defaults `VITE_API_BASE` to `''` (same-origin `/api/*`). No `.env` or deployment config defines `VITE_API_BASE` or `CORS_ORIGIN`.

---

## 2. Existing API Endpoints (Verified Empirically)

| Method & Path | Rate Limit | Validation | Empirical Result | Issues |
| --- | --- | --- | --- | --- |
| `GET /api/health` | None | None | `200 {"status":"ok","service":"aurelia-enquiries"}` | Does not ping SQLite; always returns `ok` even if DB fails |
| `POST /api/enquiries` | 8 req / 15 min (shared IP bucket) | `enquirySchema` (Zod) | `201 {"received":true,"referenceNumber":"AJ-270101-RAKYL","id":1}` | Accepts past `travelDate` (`2020-01`); exposes sequential internal `id`; honeypot leaks validation error; malformed JSON & >32 KB body return `500` instead of `400`/`413` |
| `POST /api/itinerary-requests` | Shared 8 req / 15 min bucket | `itinerarySchema` (Zod) | Rejects 17 destinations with `400` (`Array must contain at most 16 element(s)`) | Max 16 destinations contradicts 17-destination UI; inconsistent error payload (`parsed.error.flatten()` vs `.fieldErrors`); accepts past `travelDate` |
| `GET /api/enquiries` | N/A | N/A | `404 {"error":"Not found"}` | Intentional — no public lead read endpoint |
| `OPTIONS /api/enquiries` | None | `allowedOrigins` Set | Allowed origin `204` + ACAO header; disallowed `403` + no ACAO | Strict allowlist works cleanly, though omits `Content-Type` preflight flexibility if auth headers are added later |
| Static + SPA fallback (`NODE_ENV=production`) | None | N/A | `GET /plan-your-trip` -> `200 text/html` with `#root` | Works in Express prod mode; missing on Vercel |

---

## 3. Database Schema & Persistence Audit

From read-only inspection of `server/data/aurelia.sqlite` and [server/src/database/db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts):
- `enquiries` (0 rows): `id`, `reference_number` (UNIQUE), `type`, `full_name`, `email`, `phone`, `destination`, `package_id`, `departure_city`, `travel_date`, `adults`, `children`, `budget_min`, `budget_max`, `travel_style`, `message`, `contact_preference`, `consent_given`, `status` (default `'new'`), `created_at`, `updated_at`.
- `itinerary_requests` (0 rows): `id`, `enquiry_id` (UNIQUE FK `ON DELETE CASCADE`), `destinations` (JSON text), `date_flexibility`, `travel_duration`, `preferences` (JSON text), `special_occasion`, `requirements`, `created_at`.
- **Observations:**
  - `better-sqlite3` uses parameterized prepared statements (immune to SQL injection).
  - `WAL` mode and `foreign_keys = ON` are enabled.
  - `server/data/aurelia.sqlite`, `-shm`, and `-wal` are **committed to git**, contradicting [README.md](file:///Users/sumitthakur/Documents/TravelWebsite/README.md) and [PrivacyPage](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx#L76).
  - **Missing:** No migrations system, no indexes on `status`, `created_at`, `email`, or `type`, no `updated_at` trigger, no transaction collision retry for `reference_number`, no soft-delete/retention/GDPR purge mechanism.
  - **Weak reference generator:** `createReference()` ([db.ts#L47-L51](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts#L47-L51)) uses `Math.random().toString(36).slice(2, 7)` (non-CSPRNG, ~60M possibilities per day, throws uncaught UNIQUE violation -> `500`).
  - **No graceful shutdown:** `SIGTERM`/`SIGINT` do not close SQLite or checkpoint WAL.

---

## 4. Confirmed Backend Defects

| Test Case | Expected | Actual |
| --- | --- | --- |
| `POST /api/enquiries` with `travelDate: "2020-01"` | `400 Bad Request` (past date) | **`201 Created`** (`AJ-270101-X82IC`) |
| `POST /api/itinerary-requests` with 17 selected destinations | `201 Created` | **`400 Bad Request`** (`"Array must contain at most 16 element(s)"`) |
| `POST /api/enquiries` with malformed JSON `{invalid json` | `400 Bad Request` | **`500 Internal Server Error`** |
| `POST /api/enquiries` with 40 KB message (> 32 KB limit) | `413 Payload Too Large` | **`500 Internal Server Error`** |
| `POST /api/enquiries` with honeypot `website` populated | Silent generic rejection (don't reveal honeypot field) | **`400`** returning `fields.website: ["String must contain at most 0 character(s)"]` (line 32 dead code) |
| `POST /api/enquiries` response shape | Opaque `referenceNumber` | Leaks sequential DB autoincrement `id` |
| `POST /api/enquiries` vs `POST /api/itinerary-requests` validation errors | Consistent `fields` map | `enquiry` returns `.fieldErrors`; `itinerary` returns `{ formErrors, fieldErrors }` |
| `trust proxy` configuration | Configurable `TRUST_PROXY` env | Missing — behind Vercel/Nginx/Cloudflare, `express-rate-limit` rate-limits all users under proxy IP |
| `app.listen(port)` logging & observability | Structured JSON logs, request IDs | Single `console.log`; catch blocks silently swallow all DB/runtime errors without logging |

---

## 5. Module-by-Module Capability Matrix

| Business Module | Backend Exists? | Persistence | Status |
| --- | --- | --- | --- |
| Enquiry submission | Yes (local Express) | SQLite `enquiries` | Partial — works locally, missing live deploy, email, date check |
| Trip planner submissions | Yes (local Express) | SQLite `enquiries` + `itinerary_requests` | Partial — 17-dest bug, past date allowed, missing live deploy |
| Enquiry management (read/update/assign) | **No** | N/A | **Missing** |
| Customer management (CRM) | **No** | N/A | **Missing** |
| Destination management | **No** | Hardcoded `src/data/travel.ts` | **Missing** |
| Package management | **No** | Hardcoded `src/data/travel.ts` | **Missing** |
| Itinerary management / builder | **No** | Hardcoded `src/data/travel.ts` | **Missing** |
| Journal / CMS management | **No** | Hardcoded `src/data/travel.ts` | **Missing** |
| Newsletter management | **No** | `localStorage` only (`aurelia-newsletter-request`) | **Missing** |
| Wishlist / saved journeys sync | **No** | `localStorage` only (`aurelia-wishlist`) | **Missing** |
| Quotation management | **No** | N/A | **Missing** |
| Booking management | **No** | N/A | **Missing** |
| Payment integration | **No** | N/A | **Missing** |
| Email / WhatsApp notifications | **No** | N/A | **Missing** |
| File / media uploads | **No** | Static `public/images/` | **Missing** |
| Authentication & Authorization | **No** | N/A | **Missing** |
| Admin access & audit logs | **No** | N/A | **Missing** |
| Pagination, server search & filtering | **No** | Client-side array filtering | **Missing** |
| External integrations (CRM/analytics/maps) | **No** | N/A | **Missing** |

---

## 6. Frontend-to-Backend Trace Summary

- `EnquiryForm` (`ContactPage`, `PackageDetailPage`) -> `submitEnquiry()` -> `POST /api/enquiries` (**works locally; unconfigured on Vercel static host**).
- `PlannerPage` -> `submitItinerary()` -> `POST /api/itinerary-requests` (**works locally for ≤16 destinations; fails for 17; unconfigured on Vercel**).
- `Footer` newsletter -> `localStorage.setItem('aurelia-newsletter-request', email)` (**client-only mock**).
- `WishlistProvider` -> `localStorage.setItem('aurelia-wishlist', ...)` (**client-only**).
- `PlannerPage` draft -> `localStorage.setItem('aurelia-trip-draft', ...)` (**client-only draft, appropriate for anonymous UX**).
- All catalog browsing (`destinations`, `packages`, `travelStyles`, `articles`), search, and filters -> **in-memory JS arrays from `src/data/travel.ts`**.
