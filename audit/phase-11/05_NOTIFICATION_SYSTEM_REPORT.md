# 05 — Internal Notification System Report

**Phase:** 11 of 16  
**Table:** `notifications` (`user_id`, `event_type`, `title`, `body`, `entity_type`, `entity_id`, `is_read`, `read_at`, `created_at`)  
**API:** `GET /api/admin/notifications`, `PATCH /api/admin/notifications/:id/read`, `POST /api/admin/notifications/read-all` in [crm.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/crm.ts#L409-L431)  
**UI:** Bell button, unread badge & dropdown panel inside [AdminApp.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminApp.tsx#L283-L309)

## 1. Active Genuine Event Types

Only events backed by implemented workflows are emitted:

| Event | Trigger | Recipients |
| --- | --- | --- |
| `enquiry_received` | New enquiry or manual lead persisted | All active `super_admin` & `admin` users |
| `lead_assigned` | Automatic or manual consultant assignment | Assigned staff user |
| `lead_unassigned` | No eligible consultant under active routing rule | All active `super_admin` & `admin` users |
| `followup_due` | Pending task within 60 minutes of `due_at` | Assigned staff user |
| `followup_overdue` | Pending task past `due_at` | Assigned staff user (or admins if unassigned) |
| `customer_reply` | Verified inbound Meta WhatsApp message | Lead assignee (or admins if unmatched) |
| `communication_failed` | Background job exhausted retries | All active `super_admin` & `admin` users |

Quotation and booking notification events are intentionally inactive until those modules exist.

## 2. Polling Strategy & Access Control

- **Visibility-aware polling:** Client polls `GET /api/admin/notifications` once on mount and every `60,000ms` **only while `document.visibilityState === 'visible'`**, avoiding aggressive HTTP traffic or unnecessary WebSocket overhead.
- **Per-user scoping:** SQL queries enforce `WHERE user_id = ?` on reads and read-mark updates so staff cannot read or clear another user's notifications.
- **Verified proof:** Unread badge displays real persistent count (`4` in [crm-analytics-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-analytics-1440.png), `6` in [crm-mobile-390.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-mobile-390.png)); `notificationsPersisted: true` in [phase-11-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/results/phase-11-qa.json).
