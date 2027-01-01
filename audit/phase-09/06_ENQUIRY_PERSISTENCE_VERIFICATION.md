# 06 — Enquiry Persistence Verification

Verified via automated integration test (`audit/phase-09/results/phase-09-api-proof.json`):

1. Invalid past travel month (`2024-01`) → **`400 Bad Request`**.
2. Bot honeypot (`website: "http://spam.test"`) → **`400 Bad Request`**.
3. Valid `POST /api/itinerary-requests` (`Bali`, `packageId: 'romantic-bali-escape'`, `2027-09`, `budgetMin: 75000`, `budgetMax: 150000`, `consentGiven: true`) → **`201 Created`** returning genuine reference **`AJ-270101-7FF158BC`**.
4. Unauthenticated `GET /api/admin/enquiries/AJ-270101-7FF158BC` → **`401 Unauthorized`**.
5. Authenticated `super_admin` retrieval → **`200 OK`**, returns matching `reference_number` and `itinerary` extension row; internal DB integer `id` is omitted.
6. `PATCH /api/admin/enquiries/AJ-270101-7FF158BC` (`status: 'reviewing'`) → **`200 OK`** + recorded inside `audit_logs`.
7. Test DB deleted cleanly after run (`server/data/aurelia.sqlite` untouched).
