# 07 — Email Template Inventory

**Phase:** 11 of 16  
**Source:** [emailTemplates.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/emailTemplates.ts)  
**Preview Endpoint:** `POST /api/admin/email-templates/preview` (returns `{ subject, html, text }` without sending)  
**Preview UI:** `Automation → Templates` in [AdminAutomationModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminAutomationModules.tsx) using sandboxed `<iframe sandbox="" srcDoc={...} />`

## 1. Complete Template Catalog (`9` Responsive Branded Templates)

| # | Key | Purpose | Trigger Status | Notes |
| :---: | --- | --- | --- | --- |
| 1 | `enquiry_acknowledgement` | Transactional | **Active (Workflow A)** | Sent asynchronously via `background_jobs` when provider is configured. |
| 2 | `admin_new_enquiry` | Transactional | **Active** | Internal admin alert template. |
| 3 | `consultant_assignment` | Transactional | **Active** | Consultant notification template. |
| 4 | `staff_followup_reminder` | Transactional | **Active** | Staff due/overdue task reminder template. |
| 5 | `quotation_notification` | Transactional | Event-gated preview | Awaits Quotations module before auto-triggering. |
| 6 | `booking_confirmation` | Transactional | Event-gated preview | Awaits Bookings module before auto-triggering. |
| 7 | `payment_receipt` | Transactional | Event-gated preview | Awaits Payments module before auto-triggering. |
| 8 | `travel_information` | Transactional | **Active (Manual)** | Selectable inside Lead Workspace & Unified Inbox. |
| 9 | `newsletter_confirmation` | Marketing | Opt-in preview | Includes explicit unsubscribe guidance; opt-in only. |

## 2. Security & Quality Safeguards

- **Strict XSS escaping:** Every variable passes through `escapeHtml()` (`&`, `<`, `>`, `"`, `'`), and `Subject` strips `\r`/`\n` to prevent header injection. Verified in [crm.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/crm.test.ts#L10-L23) against `<script>` and `<img onerror=...>` payloads across all 9 templates.
- **Sandboxed UI preview:** Rendered inside `<iframe sandbox="" />` (zero script execution, zero same-origin access).
- **Truthful copy:** Does not promise unestablished response SLAs, pricing guarantees, or fake office contact details.
- **Visual proof:** [crm-automation-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-automation-1440.png).
