# 06 — Booking Management Report

**Phase:** 12 of 16  
**Component:** `BookingsView` in [AdminRevenueModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminRevenueModules.tsx)  
**API:** `GET /api/admin/bookings`, `GET /api/admin/bookings/:id`, `PATCH /api/admin/bookings/:id`, `GET /api/admin/bookings/:id/pdf`

## 1. Snapshot Integrity & Separate State Dimensions

Every booking created from an accepted quotation preserves immutable financial & itinerary snapshots (`itinerary_snapshot_json`, `quotation_ref`, `quotation_version`, `currency`, `total_minor`) decoupled from future package edits.

Three independent states prevent misleading confirmations:
- **`booking_status`** (10 states): `pending_approval`, `awaiting_payment`, `payment_received`, `under_processing`, `supplier_confirmation_pending`, `confirmed`, `travel_in_progress`, `completed`, `cancellation_requested`, `cancelled`.
- **`payment_status`**: `unpaid`, `partially_paid`, `paid`, `partially_refunded`, `refunded`.
- **`supplier_confirmed`**: explicit boolean flag (`0` / `1`).

## 2. Supplier Confirmation Safety Gate (Verified)

- Receiving full payment automatically moves `booking_status` to **`supplier_confirmation_pending`** — never directly to `confirmed`.
- Attempting `PATCH /api/admin/bookings/:id` with `{ bookingStatus: 'confirmed' }` while `supplierConfirmed` is `false` returns **`409 Conflict`** (`supplierGateBlocksPrematureConfirm: true`).
- Booking PDF clearly prints `PROVISIONAL BOOKING - SUPPLIER CONFIRMATION PENDING` until both `booking_status === 'confirmed'` and `supplier_confirmed === 1` are true.
- Visual proof: [admin-bookings-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/screenshots/admin-bookings-1440.png) (`BK-270101-1AAC9C`, `INR 1,00,000.00 paid`, `supplier confirmation pending`).
