# 12 — Public Website Sync Report

**Phase:** 10 of 16  
**Admin Verification Evidence:** [phase-10-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/results/phase-10-qa.json)  
**Public API Router:** [publicCatalog.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/publicCatalog.ts)

## 1. API-Level Public Synchronization (Verified Live)

When the Express API server runs with SQLite, every CMS action in `/admin` **immediately updates the live public API** (`/api/destinations`, `/api/packages`, `/api/journal`):

| Workflow Tested (`phase-10-qa.json`) | Before | Action | Observed Public API Result | Pass |
| --- | --- | --- | --- | :---: |
| Create `draft` destination (`Demo Isle`) | `18` published | `POST /api/admin/destinations` (`status: 'draft'`) | Public list remained **`18`** (draft isolated) | Yes |
| Publish destination | `18` published | `PATCH /api/admin/destinations/demo-isle/status` (`published`) | Public list rose to **`19`** | Yes |
| Archive destination | `19` published | `DELETE /api/admin/destinations/demo-isle` | Public list returned to **`18`** | Yes |
| Update Bali itinerary (`6D → 7D`) | `6` days | Visual Itinerary Builder → `Add day` → `Save package & itinerary` | SQLite persisted **`7` days** (`itineraryBuilderSynced7Days: true`) | Yes |
| Kanban lead transition | `Asha Verma: new` | Drag/select status → `quoted` | Persisted across page reload (`kanbanPersistencePass: true`) | Yes |

## 2. Static Public Frontend Cutover Status (Important Honesty Note)

**The React public website pages (`/`, `/destinations`, `/packages`, `/journal`) still render from static TypeScript modules (`src/data/travel.ts`, `src/data/destinationExtras.ts`) rather than fetching `/api/destinations` and `/api/packages` at runtime.**

Why this architecture is currently intentional:
1. The current live deployment (`https://travel-website-roan-seven.vercel.app/`) is a **static Vercel SPA** with no persistent Node/SQLite host attached and `VITE_API_BASE` unset in [`.env.example`](file:///Users/sumitthakur/Documents/TravelWebsite/.env.example).
2. Switching public rendering to fail without an API would break the live static storefront.
3. Newsletter subscription (`Footer.tsx`) and enquiry/planner submissions already connect via `src/lib/api.ts` with honest fallback messaging when the API is absent.

**Cutover trigger:** Once a persistent production Node + Postgres (or managed DB volume) backend is provisioned and `VITE_API_BASE` is configured, hydrate public pages from `/api/destinations`, `/api/packages`, and `/api/journal` (with build-time fallback or SSR/prerendering for SEO in Phase 15).
