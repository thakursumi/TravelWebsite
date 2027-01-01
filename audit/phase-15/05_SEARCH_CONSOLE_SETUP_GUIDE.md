# 05 — Google Search Console & Analytics Setup Guide

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys  
**Canonical Origin:** `https://travel-website-roan-seven.vercel.app/`

> [!IMPORTANT]
> No Google Search Console (GSC), Google Analytics 4 (GA4), or domain DNS credentials exist in this environment. No verification tokens were invented and no DNS records were modified.

---

## 1. Current Verification & Analytics Status

| Capability | Status | Notes |
| --- | :---: | --- |
| Google Search Console verification tag / DNS TXT | **Pending owner setup** | Obtain real token from Search Console before adding to `index.html` or DNS |
| XML Sitemap (`public/sitemap.xml`) | **Ready** (`51` URLs) | Generated automatically during `npm run build` via [generate-sitemap.ts](file:///Users/sumitthakur/Documents/TravelWebsite/scripts/generate-sitemap.ts) |
| `robots.txt` (`public/robots.txt`) | **Ready** | Allows public site, disallows `/admin`, `/q/`, `/api/`, links `sitemap.xml` |
| GA4 / privacy-safe analytics instrumentation | **Not configured** | No third-party tracking script loaded; zero cookies or PII beacons emitted |

---

## 2. Step-by-Step Search Console Onboarding

1. Open [Google Search Console](https://search.google.com/search-console/).
2. **Choose Property Type:**
   - **Recommended (custom domain):** Add **Domain** property (`your-domain.com`) once custom domain replaces the temporary `.vercel.app` subdomain; verify via DNS `TXT` record at your registrar.
   - **Current Vercel host:** Add **URL prefix** property `https://travel-website-roan-seven.vercel.app/`. Verify using the **HTML tag** method (`<meta name="google-site-verification" content="<REAL_TOKEN>" />` placed inside [index.html](file:///Users/sumitthakur/Documents/TravelWebsite/index.html)) OR HTML file upload into `public/`.
3. **Submit Sitemap:**
   - Navigate to **Sitemaps** → enter `sitemap.xml` → **Submit**.
   - Confirm `51` discovered URLs and zero fetch/parse errors.
4. **Inspect Key Published URLs (URL Inspection tool):**
   - `/`
   - `/destinations`, `/destinations/bali`, `/destinations/santorini`
   - `/packages`, `/packages/romantic-bali-escape`
   - `/journal`, `/journal/slow-travel-bali`
   - `/plan-your-trip`, `/contact`
   - Click **Test Live URL** → **View Tested Page** → verify rendered `<h1>`, `<title>`, canonical URL, and JSON-LD (since this is a CSR SPA — see [02_TECHNICAL_SEO_REPORT.md](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/02_TECHNICAL_SEO_REPORT.md)).
5. **Confirm Exclusions:**
   - Ensure `/admin`, `/q/*`, `/api/*`, and unknown 404 paths appear excluded (`noindex` via `X-Robots-Tag` and `<meta name="robots">`, not just `robots.txt`).
6. **Monitor Core Web Vitals & Enhancements:**
   - Review real-user CrUX field metrics once traffic qualifies (lab metrics cannot replace field data).
   - Check `Breadcrumbs`, `Article`, `FAQPage`, and crawl errors weekly after launch.

---

## 3. Recommended Privacy-Safe Analytics Event Plan

When an authorized analytics provider is added later (with cookie/consent banner where legally required), emit **non-PII business events only** — **never** include customer names, emails, phone numbers, free-text notes, or private `/q/:token` URLs:

| Event Name | Trigger Condition | Safe Payload Parameters |
| --- | --- | --- |
| `destination_view` | Destination detail mounted | `destination_slug`, `region`, `domestic` |
| `package_view` | Package detail mounted | `package_slug`, `destination_id`, `duration_days`, `currency` |
| `catalog_search` | User commits search/filter | `surface` (`destinations`/`packages`), `style`, `region`, `results_count` (never raw email/phone) |
| `planner_step_completed` | Valid progression between steps | `step_number`, `destination_count`, `duration_bucket` |
| `enquiry_submitted` | **Only after HTTP `201`** from `/api/enquiries` or `/api/itinerary-requests` | `enquiry_type`, `source`, `destination_count` (**no** reference PII, name, email, phone) |
| `quotation_accepted` | Server-confirmed HTTP `201` on `/accept` | `currency`, `total_bucket` (server-side event preferred; **no** portal token) |
| `payment_verified` | Server-confirmed HMAC + Razorpay `captured` state | `currency`, `payment_status` (**never** frontend-only callback) |

> [!NOTE]
> Remember to update `Content-Security-Policy` (`script-src`, `connect-src`, `img-src`) in both [vercel.json](file:///Users/sumitthakur/Documents/TravelWebsite/vercel.json) and [server/src/index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts) if adding an external analytics endpoint, and update [Pages.tsx `PrivacyPage`](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx) with qualified legal counsel.
