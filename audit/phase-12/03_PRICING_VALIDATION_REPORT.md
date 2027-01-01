# 03 — Pricing Validation Report

**Phase:** 12 of 16  
**Engine:** `computeQuotationTotals()` in [pricing.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/pricing.ts)  
**Unit Tests:** [revenue.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenue.test.ts)

## 1. Authoritative Server-Side Math

- All calculations execute server-side on **integer minor units** (paise/cents) — zero client-sent totals are accepted or stored.
- Supports `10` categories (`accommodation`, `transportation`, `sightseeing`, `activities`, `meals`, `flights`, `visa_assistance`, `travel_support`, `service_charge`, `other`) and `5` pricing bases (`per_person`, `fixed_group`, `per_room`, `quantity`, `optional_addon`).
- `included: false` optional add-ons display cleanly in the breakdown without inflating subtotal.
- `per_person` multiplies by `Math.max(1, adults + children) * quantity`.
- **Tax policy:** Defaults to `taxRateBps: 0` (`taxLabel: ''`). **No GST rate or tax registration number is invented or applied automatically.**

## 2. Guardrails Verified

| Guardrail | Test Result |
| --- | :---: |
| Discount > subtotal rejected (`400`) | **PASS** (`invalidDiscountRejected: true` + unit test) |
| Tax rate outside `0–3000` bps (`0–30%`) rejected | **PASS** (unit test) |
| Deposit < `0` or > grand total rejected | **PASS** (unit test) |
| Quantity outside `1..1000` or negative unit amount rejected | **PASS** (Zod + engine guard) |
| Minor-unit calculation exact (`50000 + 3×2500 - 500 + 5% = 59850.00 INR`) | **PASS** (unit test) |
