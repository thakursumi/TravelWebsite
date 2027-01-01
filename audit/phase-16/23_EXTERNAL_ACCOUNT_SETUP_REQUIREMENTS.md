# 23 — External Account Setup Requirements (Owner Action List)

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

Because no external provider logins, tokens, or paid-account authorizations exist in this environment, please complete these exact authorized steps (never share raw passwords/OTPs in chat — enter secrets directly inside provider dashboards):

| # | Service | Exact Action Required by Owner | Why Needed |
| :---: | --- | --- | --- |
| 1 | **GitHub (`thakursumi/TravelWebsite`)** | Approve commit & push of Phases 02–16 (`main`) + optional `node_modules`/`dist` untrack commit | Triggers clean Vercel & backend builds |
| 2 | **Vercel** | Verify project connects to `main`, Vite framework, `dist` output, `SITE_URL`, and deploy (add `/api/*` rewrite once backend URL exists) | Fixes live `404`s & deploys Phases 02–16 |
| 3 | **Railway or Render** | Create Docker service from [railway.json](file:///Users/sumitthakur/Documents/TravelWebsite/railway.json) / [render.yaml](file:///Users/sumitthakur/Documents/TravelWebsite/render.yaml), attach `1 GB+` persistent disk at `/data` (or provision managed PostgreSQL), set env vars | Hosts Express API + persistent DB + jobs |
| 4 | **Razorpay** | Complete KYB; generate **Test Mode** keys & webhook secret first; test checkout; switch to Live Mode post-verification | Genuine online payments & refunds |
| 5 | **Resend or Brevo** | Verify sending domain; add `SPF`, `DKIM`, `DMARC` DNS records; create API key & webhook secret | Transactional emails & bounce tracking |
| 6 | **Meta Business / WhatsApp Cloud API** | Verify business, register phone number, approve templates, create System User token & webhook secret | Official compliant WhatsApp messaging |
| 7 | **Cloudflare R2 / S3 / Cloudinary** | Provision public image bucket + private PDF bucket (optional until admin file uploads enabled) | Persistent scalable media uploads |
| 8 | **Google Search Console & Analytics** | Verify domain/URL-prefix property, submit `sitemap.xml`, run Rich Results Test | Real indexing visibility & CrUX monitoring |
| 9 | **Legal & Tax Counsel** | Supply registered entity details, GST/tax rules, final Privacy Policy, Terms & Cancellation Policy | Commercial & regulatory compliance |
| 10 | **Custom Domain / DNS** | Connect custom domain to Vercel + `api.` subdomain to backend (optional; `.vercel.app` works meanwhile) | Branded canonical origin & same-site cookies |
