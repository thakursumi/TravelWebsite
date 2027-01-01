# 15 — CRM Analytics Verification

**Phase:** 11 of 16  
**Component:** `AnalyticsView` in [AdminAutomationModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminAutomationModules.tsx)  
**Endpoint:** `GET /api/admin/analytics` in [crm.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/crm.ts#L653-L718) (gated by `analytics:read`)

## 1. Real SQLite Metric Definitions (Zero Fabrication)

| Metric | Exact Computation |
| --- | --- |
| Total / Assigned / Unassigned leads | `COUNT(*)` on `enquiries` with active `from`, `to`, `source`, `status`, `assignee` filters |
| Conversion rate | `converted / total * 100` (1 decimal); returns `null` (`—`) when `total === 0` |
| Avg first response time | Mean of `(parseUtcMs(first_response_at) - parseUtcMs(created_at)) / 60000` in minutes; `null` when no lead progressed yet |
| Pending / Overdue tasks | Live `COUNT(*)` on `crm_tasks` (`status = 'pending'` and `due_at < nowIso`) |
| Leads by status / source / destination / package | Grouped SQLite aggregations honoring active filters |
| Consultant active workload | Active (`status NOT IN ('converted','lost','closed','archived')`) lead count per active consultant |
| Message delivery outcomes | `GROUP BY channel, status` — clearly separates `sent` (submitted) from `delivered`, `read`, `bounced`, `complained`, `failed`, `suppressed`, and `skipped_unconfigured` |

## 2. Timezone Bug Caught & Fixed During Visual QA

- **Defect spotted in first capture:** SQLite `CURRENT_TIMESTAMP` stores UTC strings without `'T'` or `'Z'` (`"2027-01-01 08:32:45"`). JS `Date.parse()` treated them as local IST (`+05:30`), inflating first-response time by `+330m`.
- **Fix applied in [crm.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/crm.ts#L668-L677):** Normalized SQLite UTC timestamps (`parseUtcMs`) prior to subtraction.
- **Verified post-fix ([crm-analytics-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-analytics-1440.png)):** `AVG FIRST RESPONSE: 0m`, `TOTAL LEADS: 2` (`2 assigned · 0 unassigned`), `PENDING TASKS: 1` (`1 overdue`), `EMAIL EVENTS: 2` (`Delivered 1`, `Sent 1`), `WHATSAPP EVENTS: 3` (`Delivered 2`, `Suppressed 1`). Also added full-width `Message delivery outcomes` bar chart with widened `148px` label tracks so zero labels truncate.
