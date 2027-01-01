# 03 — Dashboard & Analytics Report

**Phase:** 10 of 16  
**Component:** `DashboardView` in [AdminCatalogModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminCatalogModules.tsx#L16-L116)  
**Endpoint:** `GET /api/admin/overview` in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts#L36-L78)

## 1. Real Database-Powered Metrics (Zero Fabricated Data)

Every KPI card queries live SQLite tables at request time—no mocked figures, static arrays, or synthetic placeholders exist in application code:

| KPI Card | SQL Source | Permission Gate |
| --- | --- | --- |
| Destinations | `COUNT(*) FROM destinations WHERE status = 'published'` / total | All authenticated staff |
| Packages | `COUNT(*) FROM travel_packages WHERE status = 'published'` / total | All authenticated staff |
| Journal articles | `COUNT(*) FROM journal_articles` | All authenticated staff |
| Enquiries | `COUNT(*) FROM enquiries` / `status = 'new'` | `enquiries:read` (else `null` & card hidden) |
| Customers | `COUNT(*) FROM customers WHERE status = 'active'` | `customers:read` (else `null` & card hidden) |
| Newsletter | `COUNT(*) FROM newsletter_subscriptions WHERE status = 'subscribed'` | `newsletter:read` (else `null` & card hidden) |

## 2. Live Charts & Activity Feed

- **Enquiries by status:** `SELECT status, COUNT(*) AS count FROM enquiries GROUP BY status ORDER BY count DESC` (gated by `enquiries:read`).
- **Enquiries by type:** Returned by API (`SELECT type, COUNT(*) AS count FROM enquiries GROUP BY type ORDER BY count DESC`) and ready for UI tabbing.
- **Top requested destinations:** Top 6 destinations grouped from `enquiries.destination` (`COALESCE(NULLIF(destination, ''), 'Unspecified')`).
- **Recent activity table:** Latest 8 rows from `audit_logs` (`actor_email`, `action`, `entity_type`, `entity_id`, `created_at`), gated by `audit:read`.

## 3. Zero-Data & Layout Verification

- **Polished `3 × 2` KPI grid:** Screenshot [admin-dashboard-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/screenshots/admin-dashboard-1440.png) verifies `cols: "372px 372px 372px"`, `count: 6`, `rows: 2` (`18/18` destinations, `18/18` packages, `6` journal articles, `0` enquiries, `0` customers, `0` newsletter subscribers).
- **Empty states:** When `enquiries` is empty, charts render clean contextual copy (*"No enquiries recorded yet."* and *"Destination demand will appear once enquiries arrive."*) instead of blank boxes or fake bars.
- **Real audit feed verified:** `admin-dashboard-1440.png` displays real live audit rows (`auth.login`, `staff.bootstrap_created`).

## 4. Honest Gaps / Future Analytics

Not yet built (intentionally omitted rather than fabricated):

- Date-range filtering (`7d`, `30d`, `90d`, custom) and time-series trend lines.
- Revenue, confirmed bookings, quotation conversion rate, and outstanding payment KPIs (await Quotations/Bookings/Payments modules).
- Travel month preference breakdown and enquiry source attribution charts.
- UI display of `charts.enquiriesByType` (currently returned by API, not rendered as a third panel).
