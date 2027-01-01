# 06 — Contact Page Transformation

**Route:** `/contact`  
**Component:** `src/pages/ContactPage.tsx` (`5.87 kB` / `2.35 kB` gzip)

## 1. Concierge Layout & Pathways

1. **Editorial Hero** — `/images/experiences/romantic-dining.jpg`, dark scrim, `<Breadcrumb light />`, `Every journey starts with hello.`.
2. **3 Consultation Pathway Cards:**
   - `8-step trip planner` → `/plan-your-trip`
   - `Quick enquiry` (deep-teal highlight card) → switches form tab directly to `Quick enquiry` and anchors to `#enquiry-form`
   - `Curated journeys` → `/packages`
3. **Unified Enquiry Card with `Full enquiry` / `Quick enquiry` Tabs (`role="tablist"`):**
   - Both modes reuse **`EnquiryForm`** (`mode="full"` vs `mode="quick"`), posting to the single `POST /api/enquiries` API client (`src/lib/api.ts`).
   - Quick mode trims optional fields (`departureCity`, `adults`, `children`, `contactPreference`) while preserving Zod validation, phone/email checks, honeypot, privacy link, and explicit consent.
4. **Honesty & Privacy Panel:**
   - Explicitly notes no unverified phone line, WhatsApp number, physical address, or response SLA is published.
   - Links directly to `/privacy`.
5. **Concise Concierge FAQs:** 3 accordion items explaining submission storage, Quick vs Planner choice, and contact-info verification status.
6. **SEO:** `ContactPage` JSON-LD + `og:image` / `twitter:image` via `useSEO()`.
