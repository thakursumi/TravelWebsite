# 01 — Final System Architecture

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys  
**Current Live URL (stale Phase 01):** `https://travel-website-roan-seven.vercel.app/`  
**Repository:** `https://github.com/thakursumi/TravelWebsite.git` (branch `main`, base commit `b687de1f`)

---

## 1. Verified Technology Stack

| Layer | Technology | Version / Role |
| --- | --- | --- |
| Frontend SPA | React + TypeScript + Vite + React Router (CSR) | React `18.3.1`, TS `5.7.2`, Vite `5.4.21`, RR `6.28.1` |
| Styling & Motion | Tailwind CSS + modular CSS tokens + Framer Motion + Lucide | Tailwind `3.4.17`, Framer Motion `11.18.2`, Lucide `0.468.0` |
| Forms & Validation | React Hook Form + Zod | RHF `7.54.2`, Zod `3.24.1` |
| Backend API | Express + Helmet + express-rate-limit + dotenv + `tsx` | Express `4.21.2`, Helmet `8.0.0`, Node `>=20.11.0` |
| Database (current) | SQLite WAL (`PRAGMA foreign_keys = ON`) via `better-sqlite3` | `11.7.0` (`27` tables, `34` indexes) |
| Container / Hosting | [Dockerfile](file:///Users/sumitthakur/Documents/TravelWebsite/Dockerfile) (`node:20-bookworm-slim`, non-root `node`), [railway.json](file:///Users/sumitthakur/Documents/TravelWebsite/railway.json), [render.yaml](file:///Users/sumitthakur/Documents/TravelWebsite/render.yaml), [vercel.json](file:///Users/sumitthakur/Documents/TravelWebsite/vercel.json) | Ready for persistent container deploy + Vercel frontend |
| Payments | Razorpay Orders + Checkout + HMAC-SHA256 + Refunds + Webhooks | [razorpay.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/razorpay.ts) (creds pending) |
| Email / WhatsApp | Resend/Brevo + official Meta WhatsApp Business Cloud API (`v21.0`) | [providers.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/providers.ts) (creds pending) |
| Documents | Pure-TS vector PDF 1.4 generator (Itinerary, Quotation, Booking, Receipt) | [revenuePdf.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenuePdf.ts) |
| Media Assets | `139` local image files (`18` Nano Banana generated + `92` `640w`/`1024w` JPEG variants + `1200×630` OG cover) | `public/images/` (persistent CDN/R2 pending for admin uploads) |

---

## 2. Deployment Topology (Recommended Production Architecture)

```mermaid
flowchart LR
  Visitor["Browser / Crawler"] --> Vercel["Vercel Static SPA (vercel.json)"]
  Vercel -->|"Option A (recommended): same-origin /api rewrite"| API["Docker API Container (Railway / Render)"]
  Vercel -->|"Option B: VITE_API_BASE + COOKIE_SAMESITE=none"| API
  API --> Volume["Persistent Volume /data/aurelia.sqlite (Scale -> Managed PostgreSQL)"]
  API --> RZP["Razorpay API & Webhooks"]
  API --> Email["Resend / Brevo & Webhooks"]
  API --> Meta["Meta WhatsApp Cloud API & Webhooks"]
```

- **Why Option A (same-origin proxy) is strongly recommended:** Eliminates cross-site CORS complexity and preserves `COOKIE_SAMESITE=lax` session cookie security.
- **Scale Migration Path:** SQLite WAL on a single-instance persistent disk (`/data/aurelia.sqlite`) handles early launch safely with automated volume snapshots; migrate to **managed encrypted PostgreSQL** before running multi-replica horizontal scaling.
- **Zero Hardcoded Localhost:** Verified across `src/`, `server/src/`, `index.html`, and `vercel.json` (only `PORT || 3001` default).
