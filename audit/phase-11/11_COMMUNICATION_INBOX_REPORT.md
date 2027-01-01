# 11 — Unified Communication Inbox Report

**Phase:** 11 of 16  
**Component:** `InboxView` in [AdminCrmModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminCrmModules.tsx)  
**API:** `GET /api/admin/conversations`, `GET /api/admin/conversations/:ref`, `POST /api/admin/messages/email`, `POST /api/admin/messages/whatsapp` in [crm.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/crm.ts#L433-L547)

## 1. Three-Panel Workspace Design

- **Left panel:** Conversation list ordered by latest message/enquiry timestamp, channel filter (`All` / `Email` / `WhatsApp`), unread count badge.
- **Centre panel:** Chronological message history (`outbound` vs. `inbound` green-tinted cards), channel icon, delivery status pill (`queued`, `sent`, `delivered`, `read`, `bounced`, `complained`, `failed`, `suppressed`, `skipped_unconfigured`), provider label, error details, and transactional email reply composer.
- **Right panel:** Lead context summary (`Email`, `Phone`, `Preferred channel`, `WhatsApp opt-in`, `Marketing email`).

## 2. Honest Behavior & Verified Visual Proof

- **Unconfigured banner:** Whenever Email or WhatsApp Cloud API is not `connected`, an amber status banner states honestly that outbound attempts record real status (`skipped_unconfigured`) and **zero simulated inbound messages** are displayed.
- **Verified E2E thread:** Screenshot [crm-inbox-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-inbox-1440.png) shows `Asha Verma`'s genuine thread populated by the automated dry-run email acknowledgement (`EMAIL · outbound · Delivered`), dry-run WhatsApp template (`WHATSAPP · outbound · Delivered`), and HMAC-verified Meta webhook inbound reply (`WHATSAPP · inbound · Delivered — "Hi, we prefer Ubud private pool villas!"`).
- **Opening a thread marks unread messages read:** `GET /api/admin/conversations/:ref` clears `is_unread = 0` atomically.

## 3. Honest Channel Limitations

- **Inbound email reply sync (IMAP/inbound parse webhook):** Not implemented; Email panel displays outbound history and delivery webhooks (`delivered`, `bounced`, `complained`).
- **WhatsApp free-form reply composer:** UI currently exposes transactional email update reply; Meta WhatsApp Cloud API free-form text replies inside the 24-hour customer service window can be added once a verified Meta WABA is connected (approved template sends already work via `POST /api/admin/messages/whatsapp`).
