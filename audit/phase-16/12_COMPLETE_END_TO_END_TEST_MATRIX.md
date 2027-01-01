# 12 — Complete End-to-End Test Matrix

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

| Workflow | Scope Tested | Environment | Evidence | Status |
| --- | --- | --- | --- | :---: |
| **Workflow A** | Planner request → idempotent retry → enquiry persisted (`AJ-...`) → customer created → consultant auto-assigned → activity + notification + background job | Local isolated SQLite | [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) | **PASS** |
| **Workflow B** | Consultant creates quote (`180,000 INR`) → PDF (`%PDF-1.4`) → publish v1 → revise v2 (v1 token `410`) → view (`viewed`) → accept v2 → booking `BK-...` (`awaiting_payment`) → immutability guards (`409/409`) | Local isolated SQLite | [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) | **PASS** |
| **Workflow C** | Server-derived order (`amountMinor: 100` ignored → `17500000`) → bad sig `401` → cross-booking `403` → dry-run verify → idempotent replay → `paid / supplier_confirmation_pending` → receipt PDF → refund RBAC `403` / limit `409` / valid `201` → cancelled booking locks (`409/409/409`) | Local isolated SQLite (`TEST_DRY_RUN=true`) | [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) | **PASS (Dry-Run)** |
| **Workflow D** | `content_manager` creates draft destination → public `404` → publish → public `200` → archive → public `404` | Local isolated SQLite | [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) | **PASS (API)** |
| **Workflow E** | Valid HMAC Meta WhatsApp `STOP` webhook (`processed: 1`, `opt_in=0` persisted, replay `duplicates: 1`) + Razorpay webhook deduplication (`duplicate: true`) | Local isolated SQLite | [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) | **PASS** |
| **Live Production E2E** | End-to-end against `travel-website-roan-seven.vercel.app` + hosted API + real Razorpay/Email/WhatsApp | Live Cloud | Live `/admin` & `/plan-your-trip` currently `404` | **BLOCKED (Deploy & Creds)** |
