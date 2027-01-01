# 07 — Pricing and Quotation Report

**Sections:** `#pricing` deep-teal panel + `#enquire` sticky sidebar + mobile action bar in `src/pages/PackageDetailPage.tsx`

## 1. Transparent Pricing Rules

- **Currency & formatting:** Indian Rupee formatted with `Intl.NumberFormat('en-IN')` (`₹62,000`–`₹3,25,000`) on web views; ASCII-safe `INR 1,28,000` inside generated PDF 1.4 documents (standard Helvetica/Times core fonts lack `₹` glyph in WinAnsi).
- **Basis:** Clearly labeled `SAMPLE ESTIMATE FROM` / `per person` / twin-sharing sample itinerary parameters.
- **No misleading totals:** Deliberately avoids multiplying the illustrative per-person estimate by adult/child count, because occupancy, seasonality, airfare, and hotel tiers alter real quotations significantly.
- **No fabricated promotions:** Zero crossed-out prices, fake savings percentages, countdown timers, or limited-seat warnings.
- **Quotation variables disclosed clearly:**
  1. Travel dates & seasonal hotel demand
  2. Room occupancy, stay tier & extra nights
  3. Domestic/international flights & visa fees
  4. Private excursions & optional upgrades
- **Live quotation status:** Quotation calculation engine and payment checkout remain unimplemented (scheduled Phase 09–12). Both UI and PDF instruct travellers to submit a customization brief for a confirmed written quotation.
