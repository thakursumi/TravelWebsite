# 01 — Interactive Demo Architecture

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys

---

## 1. Routes & Public Entry Points

| Route / Surface | Purpose | Search Indexing |
| --- | --- | :---: |
| Desktop Header (`Admin Demo`) | Tasteful link right of `Journal` preserving primary `Plan your trip` CTA ([Header.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Header.tsx)) | Public site unchanged |
| Mobile Navigation (`Explore Admin Demo`) | Accessible inside full-screen drawer ([Header.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Header.tsx)) | Public site unchanged |
| Footer (`Explore Admin Demo`) | Listed under `COMPANY & LEGAL` ([Footer.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Footer.tsx)) | Public site unchanged |
| **`/demo-login`** | Luxury one-click Super Admin Demo launch page ([DemoLoginPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/DemoLoginPage.tsx)) | `noindex, nofollow` + `no-store` |
| **`/demo-admin/*`** | Complete reused `AdminApp` (`demoMode={true}`) + `DemoBonusModules` + persistent Demo Bar + 9-step Guided Tour ([AdminApp.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminApp.tsx)) | `noindex, nofollow` + `no-store` |
| **`/demo-preview`** | Session-isolated website preview reflecting live demo CMS updates ([DemoPreviewPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/DemoPreviewPage.tsx)) | `noindex, nofollow` + `no-store` |
| **`/api/demo/*`** | Dedicated isolated Express router ([demoRouter.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/demo/demoRouter.ts)) | `noindex, nofollow` + `no-store` |

---

## 2. Backend Isolation Architecture (Zero Client-Side Security Trust)

```mermaid
flowchart LR
  ProdClient["Production Staff (/admin)"] -->|"aurelia_session cookie"| ProdAuth["requireAuth (prodDb ONLY)"]
  ProdAuth --> ProdRouters["createAdmin/Crm/RevenueRouter"]
  ProdRouters --> ProdDB["prodDb (server/data/aurelia.sqlite or /data/aurelia.sqlite)"]

  DemoClient["Prospective Client (/demo-login -> /demo-admin)"] -->|"aurelia_demo_session cookie"| DemoAuth["requireDemoSession"]
  DemoAuth --> ALS["demoStorage.run({ sessionId, db: sessionDb })"]
  ALS --> DemoRouters["Reused createAdmin/Crm/RevenueRouter + DemoBonus"]
  DemoRouters --> SessionDB["/tmp/aurelia-demo-sessions/ds_<hash>.sqlite"]
  DemoRouters --> SimGate["isDemoContext() -> Hard-override demo_simulated"]
```

- **Shared-Nothing Database Files:** Each visitor receives a physically separate SQLite copy of `_template.sqlite` created via `copyFileSync()` in `< 3 ms`.
- **Dynamic DB Facade:** [server/src/database/db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts) exports `prodDb` (real SQLite instance) and `db` as a `Proxy` resolving to `getDemoContext()?.db ?? prodDb`. Production `requireAuth` ([middleware/auth.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/middleware/auth.ts)) imports **`prodDb` directly**.
- **Code Reuse Without Duplication:** `admin.ts`, `crm.ts`, and `revenue.ts` expose `create*Router(authMw)`, mounted with `requireAuth` for prod and `requireDemoSession` for `/api/demo/admin/*`. On the frontend, `setAdminApiPrefix('demo/')` inside [adminApi.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/adminApi.ts) routes all existing admin UI views and PDF download links (`adminApiUrl()`) to `/api/demo/admin/*`.
- **No-Secrets Demo Auth:** `POST /api/demo/session` creates an opaque 32-byte cookie (`aurelia_demo_session`, stored strictly as SHA-256 hash) with `HttpOnly`, `SameSite=Lax` (or `None; Secure` via `COOKIE_SAMESITE=none`), `4h` TTL, `DEMO_MAX_SESSIONS = 40` cap, per-IP rate limit (`12 / 15m`), and `10m` background cleanup ticker.
