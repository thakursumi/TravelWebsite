# 03 — Complete Environment Variable Matrix

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys  
**Template:** [.env.example](file:///Users/sumitthakur/Documents/TravelWebsite/.env.example) *(zero secret values shown or committed; `.env` is absent locally and git-ignored).*

---

## 1. Frontend Build-Time Variables (Public-Safe ONLY — **Never** Put Secrets Here!)

| Variable | Referenced In | Required? | Production Example / Rule |
| --- | --- | :---: | --- |
| `SITE_URL` | [generate-sitemap.ts](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/generate-sitemap.ts) | Yes (build) | `https://travel-website-roan-seven.vercel.app` (or custom domain) |
| `VITE_API_BASE` | [api.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/api.ts), [adminApi.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/adminApi.ts), [QuotationPortalPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/QuotationPortalPage.tsx) | Optional | Empty `""` when same-origin `/api` proxy or Express serves `dist/`; else `https://api.your-domain.com` |

---

## 2. Backend Core & Security Variables

| Variable | Referenced In | Required? | Production Value / Rule |
| --- | --- | :---: | --- |
| `NODE_ENV` | `index.ts`, `auth.ts` | **Yes** | `production` (enables `; Secure` cookies, hides `/api/docs.json`, serves `dist/`) |
| `PORT` | [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) | Yes | `3001` (or host-assigned `$PORT`) |
| `DB_PATH` | [server/src/database/db.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/database/db.ts) | **Yes** | `/data/aurelia.sqlite` (must sit on persistent mounted volume!) |
| `CORS_ORIGIN` | [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) | Yes if split | Exact comma-separated frontend origins (e.g. `https://your-domain.com`) — never `*` |
| `TRUST_PROXY` | [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) | **Yes** | `1` behind Railway / Render / Vercel / Cloudflare / Nginx |
| `COOKIE_SAMESITE` | [server/src/routes/auth.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/auth.ts) | Optional | `lax` (default, same-origin proxy); `none` **only** on HTTPS cross-site split |
| `AUTO_SEED` | [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) | No | `true` **only** on initial empty DB boot; then set `false` |
| `DISABLE_JOB_RUNNER` | [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) | No | `false` in prod (runs 60s background job ticker) |
| `BUSINESS_TIMEZONE` | `.env.example` / settings | Optional | `Asia/Kolkata` |
| `TEST_DRY_RUN` | `providers.ts`, `razorpay.ts` | **CRITICAL** | **`false`** in production! (`true` strictly in isolated local QA) |

---

## 3. One-Time Admin Bootstrap Variables (`npm run admin:create` Only)

| Variable | Rule |
| --- | --- |
| `ADMIN_EMAIL` | Real owner email (unset after bootstrap) |
| `ADMIN_NAME` | Full name (min `2` chars) |
| `ADMIN_PASSWORD` | Strong unique `12+` char passphrase (never logged/committed) |
| `ADMIN_ROLE` | `super_admin` |

---

## 4. External Integration Secret Variables

| Group | Variables |
| --- | --- |
| Email (`Resend` or `Brevo`) | `EMAIL_PROVIDER`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `BREVO_API_KEY`, `BREVO_WEBHOOK_SECRET` |
| Meta WhatsApp Cloud API | `WHATSAPP_API_VERSION` (`v21.0`), `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN` |
| Razorpay Payments | `RAZORPAY_KEY_ID` (`rzp_test_` first → `rzp_live_`), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| Future Media Storage | Not referenced in code yet (add S3/R2/Cloudinary env vars when binary upload adapter is implemented) |
| QA Script Only | `APP_URL` ([scripts/browser-smoke.mjs](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/browser-smoke.mjs)) |

> [!CAUTION]
> **Security Check:** Zero private backend secrets appear in `VITE_*` variables or `dist/assets/*.js`.
