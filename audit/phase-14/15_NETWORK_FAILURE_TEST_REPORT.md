# 15 — Network Failure & Resilience Report

**Phase:** 14 of 16

- **Aborted API submission test (`after-and-crossbrowser.json`):** Intercepting `POST /api/enquiries` via `page.route(..., route.abort('failed'))` threw cleanly (`enquiryAbortThrowsError: true`, `offlineFallbackNoFakeSuccess: true`).
- **Request timeouts:** `src/lib/api.ts` enforces a `12,000ms` `AbortController` timeout with honest user-facing error copy (never reports fake success when offline or when API returns `404`/`5xx`).
- **Broken image fallback:** `<Image />` in [Shared.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx) falls back cleanly to `/icons/favicon.svg` on `onError`.
- **Disconnected static deployment:** `adminFetch` detects `404` when `VITE_API_BASE` is unset and shows a clear message that the API server is not connected.
- **No unsafe offline payments or bookings:** Order creation and payment verification strictly require live server confirmation.
