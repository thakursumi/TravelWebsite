# 07 — Razorpay Integration Guide

**Phase:** 12 of 16  
**Adapter:** [razorpay.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/razorpay.ts)  
**CSP Updated:** `scriptSrc` & `frameSrc` allow `https://checkout.razorpay.com`, `connectSrc` allows `https://api.razorpay.com` in [index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts#L45-L56).

## 1. Official Endpoints & Modes

- **Order creation:** `POST https://api.razorpay.com/v1/orders` (HTTP Basic auth with `RAZORPAY_KEY_ID:RAZORPAY_KEY_SECRET`).
- **Payment fetch & capture confirmation:** `GET https://api.razorpay.com/v1/payments/{id}`.
- **Refund API:** `POST https://api.razorpay.com/v1/payments/{id}/refund`.
- **Checkout script:** Loaded lazily inside `QuotationPortalPage.tsx` from `https://checkout.razorpay.com/v1/checkout.js` strictly when configured (never collects raw card numbers or CVVs).
- **Mode detection:** Automatically distinguishes `dry_run` (`TEST_DRY_RUN=true`), `test` (`rzp_test_*`), `live` (`rzp_live_*`), and `unconfigured` (default).

## 2. Honest Integration Status

**`not_configured` (no Razorpay API keys exist in the repository).** Zero keys were invented and zero live charges were attempted. When unconfigured, `/api/portal/bookings/:token/create-order` returns `503` and the customer portal displays a clear notice that no card data is collected. In isolated QA (`TEST_DRY_RUN=true`), the full order → verification → webhook → refund pipeline ran end-to-end cleanly.
