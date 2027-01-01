# 09 — Backend Integration Status

| Capability | Status | Details |
| --- | --- | --- |
| Local Express + SQLite enquiry persistence | **WORKING & VERIFIED** | Tested in `task-705` against isolated `/tmp/aurelia-p8-qa.sqlite`: `enquiriesCount: 2` (`1` itinerary w/ `Bali, Japan` + `package_id: 'romantic-bali-escape'`; `1` quick contact). |
| Cloud / Production Database (Postgres / Supabase / Turso) | **NOT YET IMPLEMENTED** | Scheduled Phase 09. Current Vercel preview hosts static frontend only (`vercel` CLI also absent locally). |
| Transactional Email / WhatsApp / CRM dispatch | **NOT YET IMPLEMENTED** | Scheduled Phase 09+. UI does not claim a real consultant received an email or message. |
| Admin Enquiry Dashboard / Read API | **NOT YET IMPLEMENTED** | Intentionally no public `GET /api/enquiries` endpoint exists (prevents PII exposure). Scheduled Phase 10+. |
| Authenticated Cross-Device Drafts | **NOT YET IMPLEMENTED** | Drafts remain device-local (`localStorage`), PII-free, with 14-day expiration. |
| Newsletter Backend Subscription | **LOCAL DEMO ONLY** | Footer newsletter remains local-only demonstration pending Phase 09 backend. |
