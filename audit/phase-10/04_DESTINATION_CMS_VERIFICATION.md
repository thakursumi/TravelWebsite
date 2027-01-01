# 04 — Destination CMS Verification

**Phase:** 10 of 16  
**Component:** `DestinationsView` in [AdminCatalogModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminCatalogModules.tsx#L130-L303)  
**Endpoints:** `GET/POST /api/admin/destinations`, `PATCH /api/admin/destinations/:id`, `PATCH /api/admin/destinations/:id/status`, `DELETE /api/admin/destinations/:id` in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts#L247-L343)

## 1. Implemented Capabilities

- **Listing & filtering:** Real-time text search (`name`, `country`, `region`) and status filter (`All statuses`, `Published`, `Draft`, `Archived`).
- **Create:** Modal/drawer form validated server-side with `destWriteSchema` (slug regex `^[a-z0-9-]+$`, tagline min `4`, intro min `10`, required country/region/bestTime/duration/image). Duplicate ID/slug returns `409 Conflict`.
- **Edit:** Partial `PATCH` updates any subset of fields while preserving immutable `id` and recording `destination.updated` in `audit_logs`.
- **Lifecycle controls:**
  - `Publish` / `Unpublish` (`draft` ↔ `published`) via `PATCH /api/admin/destinations/:id/status`.
  - `Archive` (soft delete via `DELETE /api/admin/destinations/:id`) sets `status = 'archived'` rather than hard-deleting rows.
  - **Referential safety:** Archiving is **blocked with `409 Conflict`** if any non-archived `travel_packages` row references that destination (`SELECT COUNT(*) FROM travel_packages WHERE destination_id = ? AND status != 'archived'`).
- **Preview link:** Each row includes an external `View` link to `/destinations/:slug`.
- **RBAC:** Read requires `destinations:read`; create/edit/publish/archive buttons and endpoints require `destinations:write` (`super_admin`, `admin`, `content_manager`).

## 2. Verified Live State & Screenshot

- Seeded catalog rendered inside [admin-destinations-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/screenshots/admin-destinations-1440.png): **`18` published destinations** (`Bali`, `Maldives`, `Japan`, `Switzerland`, `Amalfi Coast`, `France`, `Dubai`, `Thailand`, `Vietnam`, `Singapore`, `Kashmir`, `Kerala`, `Rajasthan`, `Goa`, `Ladakh`, `Andaman Islands`, `New Zealand`, `Santorini`).
- E2E QA (`phase-10-qa.json` → `destinationCmsSyncPass: true`): Created synthetic `Demo Isle` as `draft` (public `/api/destinations` stayed at `18`), published it (public API increased to `19`), archived it (public API returned to `18`).

## 3. Fields Editable in UI vs. API-Only

| Editable in Drawer UI | Accepted by API (`destWriteSchema`) / Pending UI Inputs |
| --- | --- |
| `id` (new only), `name`, `country`, `region`, `bestTime`, `duration`, `status`, `tagline`, `intro`, `image` | `domestic` toggle, `experiences[]`, `styles[]`, `tip`, `coordinates`, `gallery`, `practical_json` / FAQ editor |

Also note: table pagination is not yet added because `18` records fit cleanly on one screen; add server-side pagination when catalogue scales beyond `~100` records.
