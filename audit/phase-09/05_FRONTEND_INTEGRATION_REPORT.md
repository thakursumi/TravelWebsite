# 05 — Frontend Integration Report

**Client:** `src/lib/api.ts` (typed fetch wrapper with `12s` `AbortController` timeout, `credentials: 'same-origin'`, `VITE_API_BASE` support, honest `404` static-preview messaging).

## Connected Workflows Verified End-to-End

| Frontend Module | API Endpoint | Integration Status |
| --- | --- | --- |
| `EnquiryForm` (`PackageDetailPage` + `ContactPage` full & quick) | `POST /api/enquiries` | **LIVE & VERIFIED** against Express + SQLite |
| `PlannerPage` (8-step wizard) | `POST /api/itinerary-requests` | **LIVE & VERIFIED** against Express + SQLite |
| `Footer` newsletter (with explicit opt-in consent box) | `POST /api/newsletter` | **LIVE & VERIFIED** (browser test + API proof; never fakes success if API absent) |
| Catalog typed helpers (`fetchDestinationsApi`, `fetchDestinationBySlugApi`, `fetchPackagesApi`, `fetchPackageBySlugApi`, `fetchJournalApi`, `checkApiHealth`) | `GET /api/*` | **READY & VERIFIED** on server API |

## Static Preview Deployment Note

Public catalogue views (`Home`, `DestinationsPage`, `PackagesPage`, detail pages) still read the identical canonical TypeScript datasets (`src/data/travel.ts`) at render time so the static Vercel deployment (`VITE_API_BASE` unset) continues operating with zero blank screens or fake fallback switches. Cutting those views over strictly to API-only reads is ready once a persistent cloud Node/Postgres backend host is provisioned and `VITE_API_BASE` is configured.
