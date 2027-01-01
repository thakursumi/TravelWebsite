# 13 — API Documentation

Machine-readable OpenAPI 3.1 contract: [openapi.json](file:///Users/sumitthakur/Documents/TravelWebsite/server/openapi.json)  
Served at `GET /api/docs.json` **only when `NODE_ENV !== 'production'`** (returns `404` in production).

## Authentication Schemes
- **Cookie (`aurelia_session`):** `HttpOnly; SameSite=Lax; Path=/` (`Secure` in production) set by `POST /api/auth/login`.
- **Bearer token:** `Authorization: Bearer <token>` accepted by `requireAuth`.

## Response Conventions
- **200 / 201:** JSON payload (`{ total, limit, offset, items }` for paginated lists; `{ received: true, referenceNumber }` for submissions).
- **400:** Validation error (`{ error, fields }`) or malformed JSON / honeypot rejection.
- **401:** Missing, expired, or revoked session.
- **403:** Authenticated staff lacks required RBAC permission.
- **404:** Missing record or draft/archived record on public endpoints.
- **409:** Unique slug/ID conflict or attempting to archive a destination referenced by active packages.
- **413:** Body exceeds `32kb`.
- **429:** Rate limit exceeded (`draft-7` headers).

## Sample Synthetic Request
```bash
curl -X POST http://localhost:3001/api/newsletter \
  -H "Content-Type: application/json" \
  -d '{"email":"reader@example.invalid","consentGiven":true}'
```
*(No real customer credentials or live keys included.)*
