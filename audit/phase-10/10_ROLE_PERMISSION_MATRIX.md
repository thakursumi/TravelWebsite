# 10 — Role & Permission Matrix

**Phase:** 10 of 16  
**Backend Enforcement:** [rbac.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/auth/rbac.ts) & `requirePermission` in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts)  
**Frontend Nav Helper:** `ROLE_CAN` in [adminApi.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/adminApi.ts#L42-L54)

> Backend middleware is authoritative. Frontend navigation hiding (`ROLE_CAN`) is purely UX convenience; direct requests from under-privileged roles return `403 Forbidden`.

## 1. Complete `6 Roles × 17 Permissions` Matrix

| Permission | `super_admin` | `admin` | `travel_consultant` | `content_manager` | `support_staff` | `analyst` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| `destinations:read` | Yes | Yes | Yes | Yes | Yes | Yes |
| `destinations:write` | Yes | Yes | — | Yes | — | — |
| `packages:read` | Yes | Yes | Yes | Yes | Yes | Yes |
| `packages:write` | Yes | Yes | — | Yes | — | — |
| `enquiries:read` | Yes | Yes | Yes | — | Yes | Yes |
| `enquiries:write` | Yes | Yes | Yes | — | — | — |
| `customers:read` | Yes | Yes | Yes | — | Yes | — |
| `customers:write` | Yes | Yes | Yes | — | — | — |
| `journal:read` | Yes | Yes | Yes | Yes | — | — |
| `journal:write` | Yes | Yes | — | Yes | — | — |
| `media:read` | Yes | Yes | — | Yes | — | — |
| `media:write` | Yes | Yes | — | Yes | — | — |
| `newsletter:read` | Yes | Yes | — | — | — | Yes |
| `settings:read` | Yes | Yes | — | — | — | — |
| `settings:write` | Yes | Yes | — | — | — | — |
| `staff:manage` | Yes | — | — | — | — | — |
| `audit:read` | Yes | Yes | — | — | — | Yes |

## 2. Role-Aware API Behavior

- **`GET /api/admin/overview`:** Returns `null` for `enquiriesTotal`, `enquiriesNew`, `customersTotal`, and `newsletterSubscribers` when the authenticated role lacks read permission, and returns `[]` for unauthorized chart datasets or `recentAudit`.
- **`GET /api/admin/search?q=`:** Queries only tables the signed-in role has `:read` permission for, preventing cross-role metadata enumeration.
- **Staff lifecycle protection (`PATCH /api/admin/staff/:id`):** Only `super_admin` holds `staff:manage`. Disabling or demoting the **final active `super_admin`** returns **`409 Conflict`** (*"Cannot disable or demote the final active super_admin account."*).

## 3. UI Alignment Note

`AdminCatalogModules.tsx` and `AdminOpsModules.tsx` gate mutation controls (`New destination`, `Edit`, `Publish`, `Archive`, `Clone`, Kanban drag/drop, `internal_notes`, `Add customer`) against exact matching roles, and `AdminApp.tsx` hides unauthorized sidebar links. Notice one minor refinement opportunity: route guards inside `<Routes>` still render the component if a restricted user types `/admin/settings` manually, though the backend blocks the API call with `403` and renders an inline error box cleanly.
