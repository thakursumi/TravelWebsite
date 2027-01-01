# 04 — Quotation PDF Verification

**Phase:** 12 of 16  
**Generator:** `generateQuotationPdf()` in [revenuePdf.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenuePdf.ts)  
**Endpoints:** `GET /api/admin/quotations/:id/pdf` (RBAC `quotations:read`) & `GET /api/portal/quotations/:token/pdf` (valid non-revoked/non-expired token)

## 1. Document Architecture (Pure-TS Binary PDF 1.4)

Built directly as a genuine vector text PDF (`%PDF-1.4` with Helvetica, Helvetica-Bold, Times-Roman fonts, xref offsets, pagination continuation headers, and `%%EOF` trailer) — zero screenshot rasterization and zero Chromium/Puppeteer runtime dependency.

Includes Aurelia Deep Teal (`#10272B`) cover banner with Champagne Gold (`#C8A477`) rule, Warm Ivory (`#F7F3EC`) summary box, itemized pricing breakdown, subtotal/discount/optional tax/grand total/deposit/balance, multi-day proposed itinerary, inclusions, exclusions, terms/validity, page numbers (`Page X / Y`), and honest footer disclaimer (*"Personalized proposal subject to final supplier availability."*).

## 2. Verification Results

- **Unit test ([revenue.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenue.test.ts)):** Header `%PDF-1.4`, trailer `%%EOF`, reference string present.
- **E2E binary download check ([phase-12-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-12/results/phase-12-qa.json)):** `allThreePdfsValid: true` (`HTTP 200`, `Content-Type: application/pdf`, `Content-Disposition: attachment`, valid `%PDF-1.4` header, `%%EOF` trailer, `> 500` bytes).
- **Access protection:** Admin PDF requires cookie auth + `quotations:read`; customer PDF requires unrevoked, unexpired opaque token (`404`/`410` otherwise).

## 3. Honest Enhancement Note

Embedding high-resolution destination JPEG photo XObjects directly inside the server-generated quotation PDF is noted as a future visual upgrade; the current generator produces crisp, lightweight vector-typography proposals.
