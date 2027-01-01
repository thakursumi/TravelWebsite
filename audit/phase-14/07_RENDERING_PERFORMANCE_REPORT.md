# 07 — Rendering & State Performance Report

**Phase:** 14 of 16

- **Zero artificial loaders / opacity blocking:** Updated `PageTransition` ([Shared.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx#L394-L406)) from `initial={{ opacity: 0, y: 7 }}` (`0.38s`) to `initial={{ opacity: 0.92, y: 5 }}` (`0.28s`) with `id="main-content" tabIndex={-1}` so first-paint text stays readable immediately.
- **Passive scroll listener:** `Header.tsx` attaches scroll listener with `{ passive: true }` and cleans up cleanly on unmount.
- **Debounced search:** Admin global search (`AdminApp.tsx`) debounces at `200ms`; package/destination filters compute purely in-memory over bounded datasets without redundant network churn.
- **Visibility-aware polling:** Admin notification badge polls every `60,000ms` **only when `document.visibilityState === 'visible'`**.
- **Duplicate suppression:** Enquiry/itinerary submissions accept `X-Idempotency-Key`; payment orders reuse open `created` orders; webhooks deduplicate via `webhook_events.external_event_id UNIQUE`.
