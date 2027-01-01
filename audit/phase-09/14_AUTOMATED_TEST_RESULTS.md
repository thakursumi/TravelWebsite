# 14 — Automated Test Results

**Date:** 2027-01-01 (`task-789` + footer browser E2E check)

| Suite | Result | Details |
| --- | --- | --- |
| `npm run lint` | **PASS** | `0` errors, `0` warnings |
| `npm run test` (Vitest `2.1.9`) | **PASS** | **`6` files, `27/27` tests** (`auth.test.ts` 3, `filters.test.ts` 6, `travel.test.ts` 6, `packages.test.ts` 6, `itineraryPdf.test.ts` 2, `planner.test.ts` 4) |
| `npm run build` | **PASS** | `5.29s`, `0` TS errors, `51` sitemap URLs |
| OpenAPI JSON syntax | **PASS** | `OPENAPI_VALID` |
| Full-stack integration proof ([phase-09-api-proof.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-09/results/phase-09-api-proof.json)) | **PASS** | Double-seed idempotency, catalog queries/filters/sorts/recs, enquiry `AJ-270101-7FF158BC` persistence, `401` unauth block, `403` RBAC block, draft isolation, media path/MIME rejection, no `password_hash` leak, newsletter subscribe/dedupe/unsubscribe, `7` audit logs, logout revocation, prod `/api/docs.json` `404` |
| Footer newsletter browser check | **PASS** | Real `POST /api/newsletter` save confirmed in Chromium, `errors: []`, `ov1440: false`, `ov320: false` |
