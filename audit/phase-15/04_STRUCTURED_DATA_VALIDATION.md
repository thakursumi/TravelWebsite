# 04 — Structured Data (JSON-LD) Validation Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

> [!IMPORTANT]
> **Integrity Policy:** Zero fabricated ratings, aggregate reviews, business street addresses, phone numbers, certifications, hotel partnership claims, confirmed prices, or real-time availability (`Offer.availability`) are emitted anywhere in JSON-LD.

---

## 1. JSON-LD Schema Coverage Matrix

| Route / File | Schema Types Emitted | Injection Mode | Fabricated Claims? | Status |
| --- | --- | :---: | :---: | :---: |
| Global [index.html](file:///Users/sumitthakur/Documents/TravelWebsite/index.html) | `WebSite`, `Organization` | **Static HTML** (Phase 15) | None (`name`, `url`, `logo` only) | **PASS** |
| `/destinations` ([DestinationsPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/DestinationsPage.tsx)) | `CollectionPage` | Client (`useSEO`) | None | **PASS** |
| `/destinations/:slug` ([DestinationDetailPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/DestinationDetailPage.tsx)) | `TouristDestination`, `BreadcrumbList`, `FAQPage` (visible FAQs only) | Client (`useSEO`) | None | **PASS** |
| `/packages` ([PackagesPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/PackagesPage.tsx)) | `CollectionPage` | Client (`useSEO`) | None | **PASS** |
| `/packages/:slug` ([PackageDetailPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/PackageDetailPage.tsx)) | `TouristTrip` (`itinerary` as `ItemList`), `BreadcrumbList`, `FAQPage` (visible FAQs only) | Client (`useSEO`) | None — deliberately omits fake `AggregateRating` / `Offer.availability` | **PASS** |
| `/journal/:slug` ([Pages.tsx `ArticlePage`](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx)) | `Article`, `BreadcrumbList` | Client (**Added Phase 15**) | None (no fake author credentials/dates) | **PASS** |
| `/contact` ([ContactPage.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/ContactPage.tsx)) | `ContactPage` | Client (`useSEO`) | None | **PASS** |

---

## 2. Static Fallback JSON-LD Sample ([index.html](file:///Users/sumitthakur/Documents/TravelWebsite/index.html))

```json
{"@context":"https://schema.org","@type":"WebSite","name":"Aurelia Journeys","url":"https://travel-website-roan-seven.vercel.app/"}
{"@context":"https://schema.org","@type":"Organization","name":"Aurelia Journeys","url":"https://travel-website-roan-seven.vercel.app/","logo":"https://travel-website-roan-seven.vercel.app/icons/favicon.svg"}
```

---

## 3. Validation Status & Rich Results Notes

- **DOM JSON-LD Parse Check:** Verified across all `51` sitemap routes in [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) (`ldCount >= 2` on every route because global static `WebSite` + `Organization` sit in `index.html`, plus route-specific schemas injected cleanly by `useSEO()` with unmount cleanup — zero duplicates!).
- **External Validator Check (`validator.schema.org` / Google Rich Results Test):** **Not executed externally** (local build is not publicly deployed yet with Phase 15 changes). Run Rich Results Test & Schema Markup Validator against the production URL immediately after deployment.
- **Rich Results Eligibility Note:** Not every valid Schema.org type (`TouristDestination`, `TouristTrip`, `CollectionPage`, `ContactPage`) produces Google Rich Results snippets; `FAQPage`, `BreadcrumbList`, and `Article` match visible page content cleanly. Add verified `datePublished`/`author` on `Article` and `TravelAgency` contact fields **only** after the business owner supplies verified real entity data.
