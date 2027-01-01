# 01 — Trip Planner Audit

**Project:** Aurelia Journeys  
**Phase:** 08 of 16 — Advanced Personalized Trip Planner, Complete Enquiry Workflows & Customer Conversion  
**Audit Date:** 2027-01-01  
**Workspace:** `/Users/sumitthakur/Documents/TravelWebsite`

## 1. Pre-Phase 08 State

Prior to Phase 08, `/plan-your-trip` and `/contact` resided inside `src/pages/Pages.tsx`:

| Area | Pre-Phase 08 State | Audit Finding |
| --- | --- | --- |
| Route splitting | Bundled inside `Pages.tsx` (~155 kB) | Not independently lazy-loaded. |
| Draft privacy | Stored `fullName`, `email`, and `phone` indefinitely in `localStorage['aurelia-trip-draft']` | No draft versioning, no expiration TTL, no PII stripping, and no explicit `Start over / Clear draft` action. |
| Step 01 (Where) | Flat clickable destination grid | No destination search, no Domestic/International filter, no `"Open to suggestions"` undecided state, and no `?package=` context prefill. |
| Step 02 (When) | Mandatory month input | No `"Still deciding on dates"` undecided option. |
| Step 03 (Who) | Adults/children/city/occasion selects | No quick group-type pills (`Solo`, `Couple`, `Family`, `Friends`, `Group`). |
| Step 04 (How) | `9` moods only | Missing `Food experiences`, `Nature`, `Scenic journeys`, plus optional pace & stay style preferences. |
| Step 05 (Budget) | `5` fixed INR ranges | No `"Flexible / not decided yet"` option and no rule-based sample itinerary match preview. |
| Step 06 (Notes) | Plain textarea | No optional prompt chips or live character counter. |
| Step 07 (Contact) | Name/phone/email + WhatsApp checkbox + consent | Missing preferred contact method selector & optional contact time window. |
| Layout | Progress rail + form card | No live desktop `Trip snapshot` summary card. |
| Contact page | Single full `EnquiryForm` | Lacked consultation pathway cards, Quick Enquiry tab option, and concierge FAQs. |

## 2. Backend Schema Verified (`server/src/validation/enquiry.ts`)

- `POST /api/enquiries` (`enquirySchema`) — supports `type: 'package' | 'contact' | 'callback' | 'itinerary'`, Zod validation, honeypot rejection, Helmet CSP, rate limit (`8 req / 15 min`), SQLite persistence returning `AJ-*` CSPRNG reference.
- `POST /api/itinerary-requests` (`itinerarySchema`) — transactional write across `enquiries` + `itinerary_requests` tables; supports empty `travelDate` (`''`) for undecided dates and `max(30)` destinations.

## 3. Delivered Architecture

- `src/lib/planner.ts` — Versioned PII-free draft engine (`DRAFT_VERSION = 2`, `14`-day TTL), step validators, budget mapper, and rule-based package matcher.
- `src/lib/planner.test.ts` — 4 unit test suites verifying PII stripping, legacy v1 migration, TTL expiry, corrupt JSON recovery, all step validations, and package matching.
- `src/pages/PlannerPage.tsx` — Dedicated lazy-loaded concierge wizard (`26.78 kB` / `8.60 kB` gzip).
- `src/pages/ContactPage.tsx` — Dedicated lazy-loaded concierge contact page (`5.87 kB` / `2.35 kB` gzip).
- `src/components/EnquiryForm.tsx` — Extended with `mode?: 'full' | 'quick'` (shared unified submission client `submitEnquiry()`).
- `src/styles/phase08.css` — Scoped responsive styles using Phase 03 tokens.
- **Bonus bundle optimization:** Splitting `PlannerPage` and `ContactPage` shrunk `Pages.tsx` from `155.22 kB` down to **`55.54 kB`** (`15.90 kB` gzip), isolating `EnquiryForm` (`97.36 kB` incl. `zod` + `react-hook-form`) into a shared lazy chunk loaded only on routes containing forms.
