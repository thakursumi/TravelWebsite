# 03 — Lead Assignment Report

**Phase:** 11 of 16  
**Routing Engine:** `assignImmediateTx` inside [crmWorkflow.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/crmWorkflow.ts#L86-L148)  
**Admin Endpoints:** `GET /api/admin/assignment-rules`, `PATCH /api/admin/assignment-rules/:id`, `PATCH /api/admin/staff/:id/crm`, `GET /api/admin/staff/assignable`

## 1. Concurrency-Safe Routing Modes

Automatic lead assignment runs inside a SQLite **`BEGIN IMMEDIATE` transaction** (`assignImmediateTx.immediate(...)`) so concurrent enquiries cannot double-read the same round-robin cursor:

| Mode | Behavior |
| --- | --- |
| `manual` | Leaves `assigned_to_user_id = NULL` and emits an unassigned-lead admin notification. |
| `round_robin` | Advances `assignment_rules.last_assigned_user_id` strictly among eligible active staff ordered by `id`. |
| `destination` | Matches lead `destination` against `staff_users.specializations_json`; falls back to round-robin if no specialist is eligible. |
| `style` | Matches lead `travel_style` against `staff_users.specializations_json`; falls back to round-robin if no specialist is eligible. |

## 2. Eligibility & Safety Guards

- **Disabled staff excluded:** Only `status = 'active'` and `is_available = 1` accounts in `travel_consultant`, `admin`, or `super_admin` roles qualify.
- **Workload caps enforced:** Excludes consultants whose active (non-converted/lost/closed/archived) lead count meets or exceeds `max_active_leads` (default `25`).
- **Manual reassignment guard:** `PATCH /api/admin/leads/:ref` rejects missing or disabled staff accounts with `400 Bad Request`.
- **No-eligible fallback:** Logs `lead_unassigned` activity and notifies all active `super_admin`/`admin` users via persistent `notifications`.
- **History & audit:** Every auto or manual assignment writes both a `lead_activities` timeline entry and a consultant notification; rule edits write `assignment_rule.updated` to `audit_logs`.

## 3. Verified Evidence & UI Gap Note

- E2E QA (`phase-11-qa.json`): `autoAssigned: true` — both synthetic enquiries were assigned automatically to the active `super_admin` consultant in `round_robin` mode.
- **Honest UI gap:** The Routing tab in `AutomationView` updates assignment mode (`manual` / `round_robin` / `destination` / `style`). Editing per-consultant `isAvailable`, `specializations[]`, and `maxActiveLeads` is live via `PATCH /api/admin/staff/:id/crm`, but not yet rendered as inline controls inside `StaffView`.
