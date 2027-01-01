# 08 — Role Permission Matrix

**Enforced Server-Side:** `server/src/auth/rbac.ts` + `requirePermission()` middleware  
**Unit Test:** `server/src/auth/auth.test.ts` + live HTTP `403` integration proof

| Permission | `super_admin` | `admin` | `travel_consultant` | `content_manager` | `support_staff` | `analyst` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| `destinations:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `destinations:write` | ✓ | ✓ | — | ✓ | — | — |
| `packages:read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `packages:write` | ✓ | ✓ | — | ✓ | — | — |
| `enquiries:read` | ✓ | ✓ | ✓ | — | ✓ | ✓ |
| `enquiries:write` | ✓ | ✓ | ✓ | — | — | — |
| `customers:read` | ✓ | ✓ | ✓ | — | ✓ | — |
| `customers:write` | ✓ | ✓ | ✓ | — | — | — |
| `journal:read` | ✓ | ✓ | ✓ | ✓ | — | — |
| `journal:write` | ✓ | ✓ | — | ✓ | — | — |
| `media:read` | ✓ | ✓ | — | ✓ | — | — |
| `media:write` | ✓ | ✓ | — | ✓ | — | — |
| `newsletter:read` | ✓ | ✓ | — | — | — | ✓ |
| `settings:read` | ✓ | ✓ | — | — | — | — |
| `settings:write` | ✓ | ✓ | — | — | — | — |
| `staff:manage` | ✓ | — | — | — | — | — |
| `audit:read` | ✓ | ✓ | — | — | — | ✓ |

Verified live: `travel_consultant` received **`200`** on `GET /api/admin/enquiries` and **`403 Forbidden`** on `GET /api/admin/staff`, `GET /api/admin/audit-logs`, and `POST /api/admin/destinations`.
