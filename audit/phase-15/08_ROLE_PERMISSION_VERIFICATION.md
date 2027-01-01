# 08 — Role & Permission (RBAC) Verification Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys  
**Source of Truth:** [server/src/auth/rbac.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/auth/rbac.ts) (`33` permissions × `6` roles)

All checks below were executed against **live isolated Express API endpoints** using real logged-in session cookies for every role — frontend menu hiding is never trusted as authorization.

---

## 1. Executed 6-Role API Matrix (`90 / 90` Exact Matches — [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json))

| Endpoint Probe | `super_admin` | `admin` | `travel_consultant` | `content_manager` | `support_staff` | `analyst` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /api/admin/staff` | **200** | 403 | 403 | 403 | 403 | 403 |
| `GET /api/admin/settings` | **200** | **200** | 403 | 403 | 403 | 403 |
| `GET /api/admin/audit-logs` | **200** | **200** | 403 | 403 | 403 | **200** |
| `GET /api/admin/revenue/analytics` | **200** | **200** | 403 | 403 | 403 | **200** |
| `GET /api/admin/customers` | **200** | **200** | **200** | 403 | **200** | 403 |
| `GET /api/admin/enquiries` | **200** | **200** | **200** | 403 | **200** | **200** |
| `GET /api/admin/quotations` | **200** | **200** | **200** | 403 | 403 | 403 |
| `GET /api/admin/bookings` | **200** | **200** | **200** | 403 | **200** | 403 |
| `GET /api/admin/payments` | **200** | **200** | **200** | 403 | 403 | 403 |
| `GET /api/admin/refunds` | **200** | **200** | 403 | 403 | 403 | 403 |
| `GET /api/admin/automations` | **200** | **200** | 403 | 403 | 403 | 403 |
| `GET /api/admin/destinations` | **200** | **200** | **200** | **200** | **200** | **200** |
| `GET /api/admin/media` | **200** | **200** | 403 | **200** | 403 | 403 |
| `GET /api/admin/newsletter` | **200** | **200** | 403 | 403 | 403 | **200** |
| `POST /api/admin/media` (SVG rejected) | 400 | 400 | 403 | 400 | 403 | 403 |

**Additional Mutation Check Verified:**
- `POST /api/admin/refunds` as `travel_consultant` → **`403 Forbidden`** (only `super_admin` & `admin` hold `refunds:manage`).
- `POST /api/admin/destinations` / publish / archive as `content_manager` → **`201` / `200` / `200`** (Workflow D).
- `POST /api/portal/bookings/:otherToken/verify-payment` with order belonging to Quote A → **`403 Forbidden`** (object-level isolation!).

---

## 2. Least-Privilege Notes

- `analyst` has zero write permissions (`destinations:read`, `packages:read`, `enquiries:read`, `analytics:read`, `revenue:read`, `newsletter:read`, `audit:read` only).
- `support_staff` has read-only access to enquiries, customers, tasks, messages, and bookings — zero write or financial actions.
- `content_manager` has zero access to customer PII, enquiries, quotations, bookings, payments, refunds, or audit logs.
- `admin` holds all operational/CMS/financial permissions except `staff:manage` (reserved exclusively for `super_admin`).
- Unknown roles default cleanly to `false` in `hasPermission()` (`auth.test.ts` verified).
