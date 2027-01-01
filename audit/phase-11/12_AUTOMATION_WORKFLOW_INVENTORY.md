# 12 — Automation Workflow Inventory

**Phase:** 11 of 16  
**Definitions:** Seeded idempotently inside `automation_workflows` by [crmSchema.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/crmSchema.ts#L199-L214)  
**UI:** `Automation → Workflows` in [AdminAutomationModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminAutomationModules.tsx)  
**API:** `GET /api/admin/automations`, `PATCH /api/admin/automations/:key` (gated by `automations:manage`)

## 1. Seeded Backend Workflows (`A–F`)

| Key | Name | Trigger | Default State | Implementation Status |
| --- | --- | --- | :---: | --- |
| `new_enquiry_intake` | Workflow A: New enquiry intake & acknowledgement | `enquiry.created` | **Active (`1`)** | **Live** — links/creates customer, assigns lead, notifies admins/assignee, enqueues ack email job. |
| `followup_due_reminder` | Workflow B: Follow-up due & overdue alerts | `task.due` | **Active (`1`)** | **Live** — scans pending tasks on every `jobRunner` tick, alerts once per due/overdue window. |
| `unassigned_lead_alert` | Workflow C: Unassigned lead admin escalation | `lead.unassigned` | **Active (`1`)** | **Live** — alerts all active `super_admin` & `admin` users when no consultant is eligible. |
| `communication_failure_retry` | Workflow D: Communication failure retry & alert | `message.failed` | **Active (`1`)** | **Live** — retries transient provider errors with exponential backoff up to `max_attempts`, notifies admins on permanent failure. |
| `quotation_followup_task` | Workflow E: Quotation sent follow-up | `quotation.sent` | **Locked Disabled (`0`)** | **Event-gated** — `PATCH` returns `409 Conflict` until Quotations module exists (`workflowELocked: true`). |
| `customer_reply_notify` | Workflow F: Inbound reply activity & alert | `message.inbound` | **Active (`1`)** | **Live** — records `whatsapp_inbound` activity, alerts assignee/admins, processes `STOP` opt-out. |

## 2. Security Constraints

- **No arbitrary code execution:** Workflow settings accept strictly typed Zod fields (`enabled`, `delayMinutes: 0..10080`, `maxRetries: 1..5`).
- **No fake drag-and-drop canvas:** Intentionally renders an operational table of real backend-executed workflows with `last_run_at` timestamps and instant enable/disable controls.
- **Audit logging:** Every update writes `automation.updated` to `audit_logs`.
