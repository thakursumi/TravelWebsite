# 18 — End-to-End Business Workflows Verification

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys  
**Execution Evidence:** [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) (isolated synthetic SQLite `/tmp/aurelia-p15-qa.sqlite`, `TEST_DRY_RUN=true`, zero real money/messages, cleaned up post-run).

---

## 1. Workflow A — Enquiry → CRM → Assignment → Task & Activity

1. `POST /api/itinerary-requests` with `x-idempotency-key` submitted synthetic Bali trip (`Asha Menon`, future month, `consentGiven: true`).
2. Duplicate retry returned **identical reference** (`AJ-270101-FBE70185 === AJ-270101-FBE70185`, HTTP `201`).
3. `GET /api/admin/leads/AJ-270101-FBE70185` (as `travel_consultant`) confirmed:
   - Customer record created (`customers: 1`, zero marketing opt-in inferred)
   - Auto-assigned consultant (`assigned_to_user_id: 1`)
   - Lead activity timeline populated (`acts: 2`)
   - Background acknowledgement job enqueued (`background_jobs: 1`)
- **Result:** **PASS**

---

## 2. Workflow B — Quotation → PDF → Revise → Publish → Accept → Booking

1. `travel_consultant` created quotation (`2` adults × `85,000` + `15,000` transfers − `5,000` discount = **`INR 1,80,000.00`**, `totalMinor: 18000000`).
2. `GET /api/admin/quotations/:id/pdf` returned valid `application/pdf` (`%PDF-1.4`).
3. Enabled Workflow E (`quotation_followup_task`) and published v1 → returned one-time `43`-char token (hash stored in DB).
4. Revised quotation (`discountMinor: 1000000` → v2, `totalMinor: 17500000`) → old v1 portal link returned HTTP **`410 Gone`**.
5. Published v2 → customer `GET /api/portal/quotations/:tok2` transitioned status to **`viewed`** with zero `keySecret` leakage.
6. Customer explicitly accepted v2 (`POST /accept`) → created booking **`BK-270101-275CDE`** in `awaiting_payment` status (`supplier_confirmed = 0`) + payment schedule rows + Workflow E follow-up task.
7. Phase 15 immutability checks: revising or declining accepted quote returned **`409 / 409`**.
- **Result:** **PASS**

---

## 3. Workflow C — Order → Payment Verification → Receipt → Refund Guard

1. `POST /api/portal/bookings/:tok2/create-order` sent spoofed `amountMinor: 100` → server ignored client value and derived **`17500000`** (`INR 1,75,000.00`).
2. Tampered signature rejected **`401`**; cross-booking token rejected **`403`**.
3. Valid dry-run verification credited payment (`payment_status: 'paid'`, `outstanding_minor: 0`) while keeping **`booking_status: 'supplier_confirmation_pending'`** (never auto-confirming supplier!).
4. Duplicate verification returned **`already_credited`** (idempotent).
5. `GET /api/admin/payments/:id/receipt.pdf` returned valid `%PDF-1.4`.
6. Refund checks: `travel_consultant` denied **`403`**, over-balance denied **`409`**, authorized partial refund (`2,500,000` minor units) succeeded **`201`**.
7. Cancelled-booking guards verified on second booking: reopen (`409`), offline payment (`409`), and create-order (`409`).
- **Result:** **PASS** *(Note: dry-run mode only — live Razorpay Test Mode still pending owner credentials.)*

---

## 4. Workflow D — CMS Draft Isolation → Publish → Archive

1. `content_manager` created `p15-test-isle` as `status: 'draft'` (`201`).
2. Public `GET /api/destinations/p15-test-isle` returned **`404`** (draft private).
3. `PATCH .../status` → `'published'`; public GET returned **`200`**.
4. `DELETE` archived destination; public GET returned **`404`**.
- **Result:** **PASS** *(Note: Express API verified live; static Vercel storefront sync awaits cloud API hosting.)*

---

## 5. Workflow E — Signed Webhooks & Deduplication

1. Valid HMAC-signed Meta WhatsApp webhook containing `"STOP"` processed once (`processed: 1, duplicates: 0`), persisted `whatsapp_opt_in = 0` + `whatsapp_opt_out_at` in `customers` table; replay returned `processed: 0, duplicates: 1`.
2. Valid HMAC-signed Razorpay `payment.captured` webhook processed once; replay with identical `x-razorpay-event-id` returned `duplicate: true` (zero double credit).
- **Result:** **PASS**
