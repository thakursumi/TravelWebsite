# 09 — Itinerary PDF Verification

**Generator:** `src/lib/itineraryPdf.ts` (zero-dependency pure TypeScript **PDF 1.4** builder)  
**Unit Test Suite:** `src/lib/itineraryPdf.test.ts`  
**Sample Artifact Retained:** `audit/phase-07/results/aurelia-romantic-bali-escape-itinerary.pdf` (`12,136` bytes, `2` pages)

## 1. Document Design & Content

- **Page format:** Standard A4 (`595.28 × 841.89 pt`), clean `48 pt` margins, automatic page-break detection (`ensureSpace`) preventing orphaned day headers.
- **Fonts:** Standard PDF core Type1 fonts (`Helvetica`, `Helvetica-Bold`, `Times-Roman`, `Times-Italic`) with WinAnsi/ASCII sanitization (`₹` → `INR `, smart quotes/dashes normalized cleanly).
- **Sections generated dynamically from real package & destination data:**
  1. Deep-teal (`#10272B`) masthead banner with champagne-gold (`#C8A477`) rule, title, location, duration, and indicative INR estimate.
  2. Warm ivory summary box (`Destination` + coordinates, `Duration`, `Indicative Estimate`, `Travel Styles`, `Accommodation Standard`, `Meals & Transfers`, `Flights`, `Recommended Season`).
  3. Journey Overview + explicit non-booking sample disclaimer.
  4. Highlights list.
  5. Day-by-Day Customizable Sample Itinerary (`DAY 01`..`DAY NN` badges with meal/transfer notes).
  6. Inclusions & Exclusions lists.
  7. Visa/Entry notes + local planning tip.
  8. Continuation header bar on Pages `2+` and footer showing `Page X of Y`.

## 2. Verification Evidence

- **Vitest (`src/lib/itineraryPdf.test.ts`):** All **`18 / 18`** packages generated valid `%PDF-1.4` bytes ending with `%%EOF`, containing valid `xref\n0 ` tables, package title, `INR ` price, final `DAY NN` badge, exact filename `aurelia-<slug>-itinerary.pdf`, and zero `NaN` tokens.
- **Playwright real browser downloads (`task-634`):**
  - `romantic-bali-escape` (`6D/5N`): `aurelia-romantic-bali-escape-itinerary.pdf` — **`12,136` bytes, `2` pages**.
  - `new-zealand-southern-light` (`10D/9N`): `aurelia-new-zealand-southern-light-itinerary.pdf` — **`14,891` bytes, `3` pages**.
- **Visual page inspection:** Opened both pages of `aurelia-romantic-bali-escape-itinerary.pdf` via PDF renderer (`read_file`); verified masthead, gold accent rule, summary table alignment, Day `01–02` on Page 1, continuation header + Day `03–06` + Inclusions/Exclusions + Important Notes on Page 2, and clean `Page 1 of 2` / `Page 2 of 2` footers with zero clipping or encoding artifacts.

## 3. Known Limitations

- Raster photographs are intentionally omitted from the zero-dependency PDF builder to keep generation instant offline (`< 5 ms`) and bundle weight minimal. Server-side image-rich brochure PDFs can be added later if desired.
- PDFs show `INR` rather than the Unicode `₹` glyph because standard Type1 WinAnsi fonts do not include `U+20B9`.
