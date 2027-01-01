# 08 — Homepage CMS Report

**Phase:** 10 of 16  
**Current Implementation:** `SettingsView` in [AdminOpsModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminOpsModules.tsx#L326-L361)  
**Endpoints:** `GET /api/admin/settings` and `PATCH /api/admin/settings/:key` in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts#L597-L611)

## 1. Honest Implementation Status

**A dedicated visual Homepage CMS editor (hero slides, section ordering, featured destination/package slot pickers, promotional banners, testimonial blocks) is NOT yet built.** Rather than presenting a mock or non-persisting editor, Phase 10 exposes only the real backend-persisted configuration keys currently stored in the `business_settings` SQLite table.

## 2. Currently Editable Global Settings Keys

Only these allow-listed keys are accepted by `PATCH /api/admin/settings/:key` (arbitrary keys return `400 Unknown setting key`):

| Setting Key | Purpose | Format |
| --- | --- | --- |
| `brand_name` | Brand display name (`"Aurelia Journeys"`) | JSON string |
| `sample_mode` | Flags illustrative pricing / sample catalogue state | JSON boolean |
| `default_currency` | Platform base currency (`"INR"`) | JSON string |
| `verified_social_links` | Verified social profiles array (kept `[]` until real URLs exist) | JSON array |
| `contact_info` | Verified business contact details | JSON object |

- **Audit trail:** Every save records `settings.updated` in `audit_logs`.
- **Client validation:** `SettingsView` parses JSON before calling `PATCH` and surfaces inline errors on malformed JSON.
- **RBAC:** `settings:read` to view; `settings:write` (`super_admin`, `admin`) to update.

## 3. Recommended Homepage CMS Schema (Next Increment)

To manage homepage content without editing [Home.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Home.tsx) source files, add a dedicated `homepage_sections` table (or structured `business_settings` keys with Zod schemas) plus live public API consumption:

1. Hero carousel slides (`destinationSlug`, headline, subtitle, image path, order, active flag).
2. Featured destinations selector (ordered foreign keys into `destinations`).
3. Signature journeys selector (ordered foreign keys into `travel_packages`, synced with `travel_packages.featured`).
4. Editorial spotlight and seasonal recommendation slots.
5. Typed form fields replacing raw JSON text inputs for `contact_info` and `verified_social_links`.

*Note: Currently, public `Home.tsx` continues rendering from static TypeScript data (`src/data/travel.ts`) until persistent API hosting and `VITE_API_BASE` cutover are completed.*
