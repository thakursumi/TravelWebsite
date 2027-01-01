# 23 — Remaining Production Blockers & Owner Action Checklist

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

Every item below requires **external infrastructure, live credentials, legal sign-off, or owner approval** — none can be safely fabricated in local code.

---

## 1. Critical Launch Blockers (Must Complete Before Real Customers / Live Payments)

| # | Blocker | Severity | Required Action |
| :---: | --- | :---: | --- |
| 1 | **Hosted Backend & Production Database (`ISS-003`)** | **P0** | Deploy Express API (`server/src/index.ts`) to persistent host (Railway / Render / Fly.io / Cloud Run) with **encrypted managed PostgreSQL** (replacing local SQLite), automated encrypted backups, `TRUST_PROXY=1`, `CORS_ORIGIN`, `VITE_API_BASE`, and wire public storefront pages to live CMS APIs. |
| 2 | **Live Vercel Deployment of Phases 02–15 (`ISS-001`)** | **P0** | Deploy updated build (`vercel.json` SPA rewrites, security headers, `X-Robots-Tag`, `robots.txt`, `sitemap.xml`, `og:image`, Phase 13–14 optimizations) to Vercel and verify live HTTP status/headers. |
| 3 | **Razorpay Credentials & Test-Mode Verification** | **P1** | Supply `RAZORPAY_KEY_ID` (`rzp_test_...` first!), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`; verify real Test Checkout + webhook end-to-end before switching to `rzp_live_`. |
| 4 | **Email Provider & DNS Auth (`SPF`/`DKIM`/`DMARC`)** | **P1** | Configure Resend or Brevo API key, verified `EMAIL_FROM`, webhook secret, and DNS `SPF`/`DKIM`/`DMARC` records. |
| 5 | **Legal Entity, Policies & Tax Compliance (`ISS-037`)** | **P1** | Supply real registered legal entity name, address, phone, GSTIN/tax rates, verified social URLs, and counsel-approved Privacy Policy, Terms & Conditions, Cancellation/Refund Policy, and DPDP/GDPR disclosures. |

---

## 2. Important Pre-Scale & Operational Actions

| # | Item | Severity | Action |
| :---: | --- | :---: | --- |
| 6 | **Meta WhatsApp Business Cloud API Approval** | **P2** | Complete Meta Business Verification, Phone Number ID, System User token, approved templates, webhook verify token & app secret. |
| 7 | **Object Storage for Binary Media Uploads** | **P2** | Connect Cloudflare R2 / S3 / Cloudinary with magic-byte checks, EXIF stripping, WebP/AVIF transcoding, and separate private bucket for PDFs. |
| 8 | **Dependency Remediation (`ISS-015`)** | **P1/P2** | Run non-breaking `npm audit fix` first, then schedule dedicated PRs for `zod@4`, `react-router-dom@7`, `vite`/`vitest` upgrades. |
| 9 | **Git Index Cleanup (`ISS-004` partial)** | **P2** | Owner-approved `git rm -r --cached node_modules dist` commit (`.gitignore` already covers both). |
| 10 | **Search Console, Analytics & SSR/Pre-rendering** | **P2** | Verify GSC property, submit `sitemap.xml`, run Rich Results Test on live URLs; optionally add build-time pre-rendering for non-JS crawlers/social cards. |
| 11 | **Staff Auth Hardening** | **P2** | Add self-service password reset (via verified email), optional TOTP MFA for `super_admin`/`admin`, and Redis store for rate limiting at multi-instance scale. |
| 12 | **Cross-Browser CI & Real Devices + Santorini Slot 2** | **P3** | Align Playwright browser revisions (`firefox`/`webkit`) in CI, run Lighthouse CI + physical iOS/Android checks, and replace Santorini Gallery Slot 2 once image-gen quota resets. |
| 13 | **Newsletter Unsubscribe Signed Token** | **P3** | Require HMAC/opaque token on `POST /api/newsletter/unsubscribe` before launching bulk email campaigns. |
| 14 | **Incomplete Admin Editors** | **P3** | Build standalone CMS UIs for Homepage sections, Experiences, Accommodations, Rich-Text Journal, SEO overrides, and DSAR export/erasure if required by operations team. |
