# 12 — Caching Strategy

**Phase:** 14 of 16  
**Implemented In:** [publicCatalog.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/publicCatalog.ts), [index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts), [vercel.json](file:///Users/sumitthakur/Documents/TravelWebsite/vercel.json)

| Resource Class | `Cache-Control` Header | Shared Proxy Safe? |
| --- | --- | :---: |
| Hashed Vite bundles (`/assets/*`) | `public, max-age=31536000, immutable` | Yes (`1y`) |
| Responsive width variants (`/images/responsive/*`) | `public, max-age=2592000, stale-while-revalidate=604800` | Yes (`30d`) |
| Base media assets (`/images/*`) | `public, max-age=604800, stale-while-revalidate=2592000` | Yes (`7d`) |
| Public read-only catalog APIs (`/api/destinations`, `/packages`, `/categories`, `/journal`, `/settings/public`) | `public, max-age=60, stale-while-revalidate=300` | Yes (`60s` + SWR) |
| Private Auth / Admin / Portal (`/api/auth/*`, `/api/admin/*`, `/api/portal/*`) | **`no-store`** | **No — strictly bypassed** |

**Invalidation:** CMS edits reflect immediately on direct uncached DB reads and within `60s` across shared public API caches; pricing/payment/booking verification inside `/api/portal/*` and `/api/admin/*` is **never cached** (`no-store`).
