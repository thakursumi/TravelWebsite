# 01 — Admin Architecture

**Phase:** 10 of 16 — Super Master Admin Panel, CMS, Operations & Access Control  
**Project:** Aurelia Journeys  
**Route mount:** `/admin/*` (lazy-loaded SPA sub-application isolated from public chrome)

## 1. High-Level Separation & Routing

The admin panel is embedded inside the existing React/Vite application as a dedicated, code-split sub-application mounted under `/admin/*` in [App.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/App.tsx#L25-L39).

- **Chrome isolation:** When `location.pathname.startsWith('/admin')`, `Site()` omits the public `<Header />`, `<Footer />`, and `<WishlistProvider />`, wrapping only `<ToastProvider>`, `<ErrorBoundary resetKey="/admin">`, and `<Suspense fallback={<PageSkeleton />}>`.
- **Zero public bundle leakage:** Both `AdminApp` JS (`dist/assets/AdminApp-yCdvp2SQ.js`, `50.52 kB` / `10.70 kB` gzip) and its isolated stylesheet (`dist/assets/AdminApp-C7Ulil7u.css`, `8.84 kB` / `2.37 kB` gzip) load strictly when a user navigates to `/admin/*`. Public routes load `0` bytes of admin CSS or JS.
- **No new npm dependencies:** Built entirely on existing packages (`react`, `react-router-dom`, `lucide-react`, `zod`, `express`, `better-sqlite3`) declared in [package.json](file:///Users/sumitthakur/Documents/TravelWebsite/package.json#L19-L35).

## 2. Module Topology

| Layer | File | Responsibility |
| --- | --- | --- |
| Shell & Auth Gate | [AdminApp.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminApp.tsx) | Session bootstrap (`GET /api/auth/me`), collapsible sidebar, mobile drawer, role-aware nav visibility, debounced global search (`GET /api/admin/search`), logout, nested `<Routes>`. |
| Login Gate | [AdminLoginPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminLoginPage.tsx) | Real cookie-based authentication (`POST /api/auth/login`), zero default credentials, honest provisioning note (`npm run admin:create`). |
| Catalog & Analytics | [AdminCatalogModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminCatalogModules.tsx) | `DashboardView`, `DestinationsView`, `PackagesView` (with Visual Itinerary Builder). |
| Ops, Content & Governance | [AdminOpsModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminOpsModules.tsx) | `EnquiriesView` (Table + Kanban), `CustomersView`, `JournalView`, `MediaView`, `NewsletterView`, `SettingsView`, `StaffView`, `AuditLogsView`. |
| API Client | [adminApi.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/adminApi.ts) | Typed `adminFetch` wrapper with `credentials: 'include'`, `ApiError` status propagation, deployment-disconnect `404` guidance, UI `ROLE_CAN` helper. |
| Stylesheet | [admin.css](file:///Users/sumitthakur/Documents/TravelWebsite/src/styles/admin.css) | Self-contained enterprise design system (`adm-*` namespace) loaded exclusively by `AdminApp.tsx`. |
| Backend Router | [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts) | All authenticated `/api/admin/*` endpoints behind `router.use(requireAuth)` and per-route `requirePermission(...)`. |
| Auth Router | [auth.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/auth.ts) | `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` with `express-rate-limit` (`10` attempts / `15` min). |
| RBAC Definitions | [rbac.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/auth/rbac.ts) | Canonical `ROLES` (`6` roles) and `ROLE_PERMISSIONS` (`17` permissions). |

## 3. Request & Session Architecture

```mermaid
flowchart LR
  U["Browser /admin/*"] --> SPA["AdminApp (lazy chunk)"]
  SPA -->|"credentials: include"| AUTH["/api/auth/* (HttpOnly cookie)"]
  SPA -->|"credentials: include"| ADM["/api/admin/* (requireAuth + requirePermission)"]
  AUTH --> DB[("SQLite WAL: sessions, staff_users")]
  ADM --> DB2[("SQLite WAL: 13 tables, 12 indexes")]
  ADM --> AUD["audit_logs (append-only via recordAudit)"]
```

## 4. Database Schema Compatibility & Migration

The backend reuses the 13-table SQLite WAL schema in [db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts#L12-L214). Phase 10 adds a safe, idempotent runtime check in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts#L13-L20):

- Inspects `PRAGMA table_info(enquiries)`.
- Runs `ALTER TABLE enquiries ADD COLUMN internal_notes TEXT NOT NULL DEFAULT ''` only if missing.

## 5. Sub-Routes Exposed

| Route | Component | Minimum Backend Permission |
| --- | --- | --- |
| `/admin` | `DashboardView` | Authenticated (`requireAuth`; sensitive KPIs & charts filtered by role) |
| `/admin/destinations` | `DestinationsView` | `destinations:read` (mutations require `destinations:write`) |
| `/admin/packages` | `PackagesView` | `packages:read` (mutations require `packages:write`) |
| `/admin/enquiries` | `EnquiriesView` | `enquiries:read` (status/notes require `enquiries:write`) |
| `/admin/customers` | `CustomersView` | `customers:read` (create/edit require `customers:write`) |
| `/admin/journal` | `JournalView` | `journal:read` (publish/create require `journal:write`) |
| `/admin/media` | `MediaView` | `media:read` (register requires `media:write`) |
| `/admin/newsletter` | `NewsletterView` | `newsletter:read` |
| `/admin/settings` | `SettingsView` | `settings:read` (save requires `settings:write`) |
| `/admin/staff` | `StaffView` | `staff:manage` (`super_admin` only) |
| `/admin/audit-logs` | `AuditLogsView` | `audit:read` |

## 6. Deployment Note

Because `vite.config.ts` proxies `/api` to `http://localhost:3001` only in dev, and the Express server serves `dist/` plus `/api/*` when `NODE_ENV=production`, full admin functionality requires a running Node/Express host (same-origin or cross-origin with `VITE_API_BASE` + `CORS_ORIGIN`). On a static-only Vercel deployment without a connected API, `adminFetch` detects `404` and displays: *"The Aurelia API server is not connected on this deployment."*
