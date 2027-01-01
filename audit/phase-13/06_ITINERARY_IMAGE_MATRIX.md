# 06 — Day-Wise Itinerary Image Matrix

**Phase:** 13 of 16

Following the Phase 13 principle (*"Prioritize relevance and quality over image quantity. Where no meaningful unique image is required, use a clean text-led itinerary presentation"*):

- Day-wise itinerary accordions inside `PackageDetailPage.tsx` remain clean, editorial, text-led timelines (fast-loading, scannable, accessible, zero repetitive stock spam).
- Major destination highlights and editorial imagery appear in each destination's dedicated 3-image gallery (now upgraded with `12` new bespoke destination photographs!) and package hero mosaics.
- Quotation and booking PDFs (`revenuePdf.ts` / `itineraryPdf.ts`) use lightweight vector typography PDF 1.4 output rather than embedding heavy bitmap files into downloadable customer documents.
