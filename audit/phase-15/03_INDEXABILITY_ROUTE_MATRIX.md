# 03 — Indexability & Route Matrix

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

> [!NOTE]
> `robots.txt` is **never** used as a security mechanism. All private routes enforce server-side authentication/RBAC (`/api/admin/*`) or 256-bit SHA-256-hashed expiring tokens (`/api/portal/*`).

---

## 1. Public & Private Route Inventory

| Route Pattern | Count | Intended Indexability | In `sitemap.xml`? | `robots.txt` | HTTP `X-Robots-Tag` | Meta `robots` | Auth / Gate |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| `/` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/destinations` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/destinations/:slug` (published) | `18` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/packages` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/packages/:slug` (published) | `18` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/experiences` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/plan-your-trip` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/about` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/journal` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/journal/:slug` (published) | `6` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/contact` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/privacy` | `1` | **Index, Follow** | Yes | Allow | None | Default indexable | Public |
| `/packages?filter=...` & `/destinations?filter=...` | Dynamic | **Do not multiply** | **No** (excluded) | Allow | None | Canonical strips query (`window.location.pathname`) | Public |
| `/admin` & `/admin/*` | All admin | **Noindex, Nofollow** | **No** | **`Disallow: /admin`** | **`noindex, nofollow`** + `no-store` | **`noindex, nofollow`** | `requireAuth` + 6-role RBAC |
| `/q/:token` | Dynamic | **Noindex, Nofollow** | **No** | **`Disallow: /q/`** | **`noindex, nofollow`** + `no-store` | **`noindex, nofollow`** | 256-bit SHA-256 expiring/revocable token |
| `/api/*` | All APIs | **Noindex, Nofollow** | **No** | **`Disallow: /api/`** | **`noindex, nofollow`** | N/A (JSON/PDF) | Public catalog or Auth/RBAC/HMAC |
| Unknown route (`*` → `NotFoundPage`) | Any | **Noindex, Nofollow** | **No** | Allow | None | **`noindex, nofollow`** | Public soft-404 UI |
| Draft / archived catalog slugs | Dynamic | **Excluded** | **No** (static seed + API `status='published'`) | Allow | N/A | N/A | API returns HTTP **`404`** |

---

## 2. `public/robots.txt` Content (Verified)

```text
User-agent: *
Allow: /
Disallow: /admin
Disallow: /q/
Disallow: /api/
Sitemap: https://travel-website-roan-seven.vercel.app/sitemap.xml
```

---

## 3. Verification Highlights

- **Total public URLs in `public/sitemap.xml`:** **`51`** (matches exact published route inventory above).
- **Dynamic query deduplication:** `useSEO()` sets `<link rel="canonical">` to `${window.location.origin}${window.location.pathname}`, so arbitrary filter URLs (`/packages?style=luxury&budget=under-100k`) automatically canonicalize back to `/packages`.
- **CMS draft privacy:** Confirmed in Workflow D — draft destination returns HTTP **`404`** on public `GET /api/destinations/:slug` and only appears (`200`) once published.
- **Note on sitemap freshness vs live CMS:** Because public pages currently build from static [src/data/travel.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/data/travel.ts), `generate-sitemap.ts` reflects static catalog builds. When live CMS hosting is attached to the storefront, expose a dynamic `/sitemap.xml` route from the database (`WHERE status = 'published'`).
