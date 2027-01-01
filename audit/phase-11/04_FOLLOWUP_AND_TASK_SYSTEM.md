# 04 — Follow-up & Task Management System

**Phase:** 11 of 16  
**Component:** `TasksView` in [AdminCrmModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminCrmModules.tsx) (plus embedded quick scheduler inside Lead Workspace)  
**Backend:** `GET/POST /api/admin/tasks`, `PATCH /api/admin/tasks/:id` in [crm.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/crm.ts#L301-L407) & `scanDueTasks()` in [jobRunner.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/jobRunner.ts#L13-L68)

## 1. Supported Task Operations

- **Task types (7):** `contact_customer`, `gather_requirements`, `prepare_itinerary`, `prepare_quotation`, `follow_up_quotation`, `confirm_details`, `resolve_question`.
- **Views / scopes:** `All`, `Mine`, `Today`, `Upcoming`, `Overdue`, `Completed`.
- **Lifecycle:** Create (optionally linked to `enquiry_ref` and `customer_id`), complete (`status = 'completed'`, stamps `completed_at`, appends `task_completed` activity), reschedule (`dueAt` resets `reminded_at` & `overdue_notified_at`), cancel.
- **RBAC:** Read requires `tasks:read`; mutations require `tasks:write` (`super_admin`, `admin`, `travel_consultant`).

## 2. Due & Overdue Alert Automation (Workflow B)

`scanDueTasks()` runs on every `jobRunner` cycle (`60s` interval or manual `POST /api/admin/jobs/run`):
- Tasks due within the next `60` minutes trigger `followup_due` notifications (`reminded_at` stamped to avoid duplicates).
- Tasks past `due_at` trigger `followup_overdue` notifications (`overdue_notified_at` stamped; falls back to active admins if unassigned).
- Business timezone defaults to `Asia/Kolkata` via `business_settings.business_timezone`.

## 3. Verified Evidence

- `phase-11-qa.json`: `overdueTaskNotificationFired: true` (synthetic overdue task triggered persistent notification cleanly).
- Screenshot [crm-tasks-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-tasks-1440.png) shows `Send tailored Bali villa shortlist` highlighted in red overdue timestamp (`2027-01-01 07:32`), `HIGH` priority badge, and `Done` / `Cancel` controls.
- Screenshot [crm-lead-workspace-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-lead-workspace-1440.png) verifies the fixed side-by-side title + `Pending` badge inside the Lead Workspace.

## 4. Pending Enhancement

A full calendar grid view (e.g., month/week layout) and UI reschedule date-picker button (`PATCH /api/admin/tasks/:id` already accepts `dueAt`) are deferred to avoid unnecessary calendar-library bloat until volume justifies it.
