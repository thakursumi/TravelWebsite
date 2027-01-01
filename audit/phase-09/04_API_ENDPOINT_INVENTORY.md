# 04 — API Endpoint Inventory

## Public Endpoints (No Auth Required)
- `GET /api/health` — Readiness probe (`database: connected|unavailable`)
- `GET /api/destinations` — Search/filter/paginate published destinations
- `GET /api/destinations/:slug` — Published destination + linked published packages
- `GET /api/packages` — Search/filter/sort/paginate published packages
- `GET /api/packages/:slug` — Published package + destination + 3 deterministic recommendations
- `GET /api/categories` — Published travel categories (`8`)
- `GET /api/journal`, `GET /api/journal/:slug` — Published journal articles
- `GET /api/settings/public` — Non-sensitive public settings
- `POST /api/enquiries` — Validated enquiry submission (rate-limited `8/15m`)
- `POST /api/itinerary-requests` — Transactional planner submission (`8/15m`)
- `POST /api/newsletter`, `POST /api/newsletter/unsubscribe` — Explicit-consent subscription lifecycle (`10/15m`)
- `GET /api/docs.json` — OpenAPI 3.1 JSON (**disabled / `404` when `NODE_ENV=production`**)

## Auth Endpoints
- `POST /api/auth/login` (`10/15m`) — scrypt verify → HttpOnly `aurelia_session` cookie
- `POST /api/auth/logout` (`requireAuth`) — revokes DB session & clears cookie
- `GET /api/auth/me` (`requireAuth`) — returns authenticated staff profile (no hash)

## Protected Admin Endpoints (`requireAuth` + `requirePermission`)
- `GET /api/admin/overview` (`enquiries:read`)
- `GET /api/admin/enquiries`, `GET /api/admin/enquiries/:ref` (`enquiries:read`), `PATCH /api/admin/enquiries/:ref` (`enquiries:write`)
- `GET /api/admin/customers` (`customers:read`), `POST /api/admin/customers` (`customers:write`)
- `GET /api/admin/destinations` (`destinations:read`), `POST`, `PATCH /:id/status`, `DELETE /:id` archive (`destinations:write`)
- `GET /api/admin/packages` (`packages:read`), `POST`, `PATCH /:id/status`, `DELETE /:id` archive (`packages:write`)
- `GET /api/admin/journal` (`journal:read`)
- `GET /api/admin/newsletter` (`newsletter:read`)
- `GET /api/admin/media` (`media:read`), `POST /api/admin/media` (`media:write`)
- `GET /api/admin/settings` (`settings:read`), `PATCH /api/admin/settings/:key` (`settings:write`)
- `GET /api/admin/staff` (`staff:manage`)
- `GET /api/admin/audit-logs` (`audit:read`)
