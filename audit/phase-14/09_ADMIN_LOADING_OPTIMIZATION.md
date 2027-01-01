# 09 — Admin Loading Optimization

**Phase:** 14 of 16

- **Complete route isolation:** `AdminApp` (`112.48 kB` / `22.94 kB` gz) and `AdminApp.css` (`11.93 kB` / `2.96 kB` gz) load **only** under `/admin/*`.
- **On-demand tab fetching:** Opening `/admin` fetches only `GET /api/auth/me` and (once signed in) `GET /api/admin/overview` + `GET /api/admin/notifications`. Destinations, Packages, Leads, Tasks, Inbox, Quotations, Bookings, Payments, Media, and Audit Logs load **strictly when visited** (never all at login).
- **Parallel fetches:** `EnquiriesView`, `AutomationView`, and `QuotationsView` use `Promise.all` for independent requests.
- **Zero chart library bloat:** Dashboard & CRM Analytics charts use lightweight CSS horizontal bars instead of loading heavy SVG chart libraries.
- **Lazy thumbnails:** `MediaView` renders all `44` thumbnails with `loading="lazy"`.
