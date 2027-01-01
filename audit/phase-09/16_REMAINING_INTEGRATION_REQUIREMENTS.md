# 16 — Remaining Integration Requirements

External services requiring owner authorization, accounts, or credentials before full commercial launch:

1. **Persistent Backend Hosting + `VITE_API_BASE`:** Deploy Express API (or migrate to Postgres/Supabase/Turso) and point Vercel frontend `VITE_API_BASE` to its HTTPS origin.
2. **Vercel Deployment Access:** Install/authorize `vercel` CLI to push `vercel.json` and Phases 02–09 frontend builds to preview/production.
3. **Admin Dashboard UI (Phase 10):** Build authenticated frontend `/admin` interface consuming the already-working `/api/auth/*` and `/api/admin/*` endpoints.
4. **Email / WhatsApp / CRM Notifications (Phase 11):** Provision SMTP/Resend/Postmark (SPF/DKIM/DMARC) for enquiry alerts, newsletter delivery, and self-service password resets.
5. **Quotations, Bookings & Payments (Phase 12):** Add quote builder, booking lifecycle tables, and authorized payment gateway (e.g., Razorpay/Stripe).
6. **Object Storage for Uploaded Media (Phase 13):** Provision S3 / Cloudflare R2 / Cloudinary bucket before enabling direct binary uploads.
7. **Live Public Catalog Cutover:** Once backend hosting is live, switch public catalog pages (`Home`, `DestinationsPage`, `PackagesPage`) to read directly from `fetchDestinationsApi` / `fetchPackagesApi`.
8. **Dependency Upgrades:** Schedule approved major upgrades for open `20` npm audit advisories (`vite`, `vitest`, `react-router-dom`, `zod`).
