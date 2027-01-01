# 13 — Revenue Analytics Report

**Phase:** 12 of 16  
**Component:** `RevenueView` in [AdminRevenueModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminRevenueModules.tsx)  
**Endpoint:** `GET /api/admin/revenue/analytics` (gated by `revenue:read`: `super_admin`, `admin`, `analyst`)

## 1. Strict Financial & Currency Separation

- **Quoted ≠ Revenue:** `quotedByCurrency` reports proposal pipeline value in its own table labeled *"Quoted Pipeline Value (Not Yet Revenue)"*.
- **Booked vs. Collected vs. Net:** `bookedByCurrency` calculates `booked_minor`, `collected_minor`, `refunded_minor`, `net_minor = collected_minor - refunded_minor`, and `outstanding_minor`.
- **Zero multi-currency mixing:** SQL aggregates strictly `GROUP BY currency`. No fabricated FX rate converts `USD` into `INR`.

## 2. Verified E2E Output ([admin-revenue-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/screenshots/admin-revenue-1440.png))

- Quotations created: `2` (`50%` acceptance rate, `1` accepted)
- Bookings created: `1` (`0` supplier-confirmed)
- **Booked / Collected / Refunded / Net / Outstanding (`INR`):** `1,00,000.00` / `1,00,000.00` / `10,000.00` / **`90,000.00`** / `0.00`
- **Quoted Pipeline:** `INR 1,00,000.00` (`1`) and `USD 5,000.00` (`1`) kept cleanly separate (`currencySeparatedNoMixing: true`).

*Note:* Date-range filters and CSV export are clean follow-up increments for `RevenueView`.
