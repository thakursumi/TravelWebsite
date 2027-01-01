# 08 — Enquiry API Contract

**Base URL:** Same-origin `/api/*` in dev/Express production, or `VITE_API_BASE` for decoupled hosting.

## 1. `GET /api/health`
- **200:** `{ "status": "ok", "service": "aurelia-enquiries", "database": "connected" }`
- **503:** `{ "status": "degraded", "service": "aurelia-enquiries", "database": "unavailable" }`

## 2. `POST /api/enquiries`
- **Rate limit:** `8` requests / `15` minutes / IP (`draft-7` headers).
- **Body (`32kb` JSON max):**
  ```json
  {
    "type": "package | contact | callback | itinerary",
    "fullName": "string (2..100)",
    "email": "string (email, max 254)",
    "phone": "string (7..15 digits)",
    "destination": "string (optional, max 240)",
    "packageId": "string (optional, max 120)",
    "departureCity": "string (optional, max 100)",
    "travelDate": "YYYY-MM future | ''",
    "adults": "int (1..20, default 2)",
    "children": "int (0..20, default 0)",
    "budgetMin": "int >= 0 (optional)",
    "budgetMax": "int >= budgetMin (optional)",
    "travelStyle": "string (optional, max 160)",
    "message": "string (optional, max 3000)",
    "contactPreference": "Email | Phone | WhatsApp",
    "consentGiven": true,
    "website": ""
  }
  ```
- **201:** `{ "received": true, "referenceNumber": "AJ-XXXXXXXX" }` (CSPRNG `crypto.randomBytes(4)`, 3x collision retry; DB integer `id` omitted).
- **400:** `{ "error": "...", "fields": { ... } }` (or silent `400` if honeypot `website` is non-empty).
- **413:** Payload exceeds `32kb`.
- **429:** Rate limit exceeded.

## 3. `POST /api/itinerary-requests`
- **Body:** `{ "enquiry": <enquirySchema with type='itinerary'>, "itinerary": { "destinations": string[1..30], "dateFlexibility": string, "travelDuration": string, "preferences": string[<=15], "specialOccasion": string, "requirements": string } }`
- **Transaction:** Inserts into `enquiries` and `itinerary_requests` atomically (`db.transaction`).
- **201:** `{ "received": true, "referenceNumber": "AJ-XXXXXXXX" }`.
