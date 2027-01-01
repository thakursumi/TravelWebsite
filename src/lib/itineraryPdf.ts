import type { Destination, TravelPackage } from '../types';

const PAGE_W = 595.28; // A4 width (pt)
const PAGE_H = 841.89; // A4 height (pt)
const MARGIN_X = 48;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BOTTOM_LIMIT = 56;

const formatPdfINR = (amount: number) => `INR ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}`;

function sanitizePdfText(input: string): string {
  return input
    .replace(/₹/g, 'INR ')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/·/g, '|')
    .replace(/′/g, "'")
    .replace(/[^\x20-\x7E]/g, (ch) => {
      const normalized = ch.normalize('NFKD').replace(/[^\x20-\x7E]/g, '');
      return normalized || '';
    })
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLines(rawText: string, maxChars: number): string[] {
  const clean = rawText
    .replace(/₹/g, 'INR ')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/·/g, '•')
    .replace(/[^\x20-\x7E]/g, (ch) => ch.normalize('NFKD').replace(/[^\x20-\x7E]/g, '') || '');
  const words = clean.split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${line} ${words[i]}`;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

class PdfBuilder {
  private pages: string[][] = [];
  private current: string[] = [];
  private y = PAGE_H - 48;

  constructor(private readonly footerTitle: string) {
    this.newPage(false);
  }

  private drawRect(x: number, y: number, w: number, h: number, r: number, g: number, b: number) {
    this.current.push(`q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f Q`);
  }

  private drawLine(x1: number, y1: number, x2: number, y2: number, width: number, r: number, g: number, b: number) {
    this.current.push(`q ${width.toFixed(2)} w ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`);
  }

  private drawText(
    font: 'F1' | 'F2' | 'F3' | 'F4',
    size: number,
    x: number,
    y: number,
    text: string,
    rgb: [number, number, number] = [0.063, 0.153, 0.169],
  ) {
    const safe = sanitizePdfText(text);
    this.current.push(`BT /${font} ${size.toFixed(2)} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${safe}) Tj ET`);
  }

  newPage(withContinuationHeader = true) {
    if (this.current.length) this.pages.push(this.current);
    this.current = [];
    // Soft warm ivory tint strip accent on top for continuation pages
    if (withContinuationHeader) {
      this.drawRect(0, PAGE_H - 36, PAGE_W, 36, 0.063, 0.153, 0.169);
      this.drawText('F2', 8.5, MARGIN_X, PAGE_H - 22, 'AURELIA JOURNEYS', [0.941, 0.839, 0.71]);
      this.drawText('F1', 8.5, PAGE_W - MARGIN_X - 180, PAGE_H - 22, this.footerTitle.slice(0, 38), [0.96, 0.94, 0.9]);
      this.y = PAGE_H - 64;
    } else {
      this.y = PAGE_H - 48;
    }
  }

  ensureSpace(needed: number) {
    if (this.y - needed < BOTTOM_LIMIT) {
      this.newPage(true);
    }
  }

  drawHeroBanner(title: string, subtitle: string, metaLine: string) {
    const bannerH = 148;
    this.drawRect(0, PAGE_H - bannerH, PAGE_W, bannerH, 0.063, 0.153, 0.169); // #10272B
    this.drawRect(0, PAGE_H - bannerH, PAGE_W, 4, 0.784, 0.643, 0.467); // #C8A477 gold line
    this.drawText('F2', 9, MARGIN_X, PAGE_H - 40, 'AURELIA JOURNEYS  |  CURATED SAMPLE ITINERARY', [0.941, 0.839, 0.71]);
    const titleLines = wrapLines(title, 34).slice(0, 2);
    let ty = PAGE_H - 76;
    for (const line of titleLines) {
      this.drawText('F3', 28, MARGIN_X, ty, line, [0.969, 0.953, 0.925]);
      ty -= 30;
    }
    this.drawText('F1', 10.5, MARGIN_X, ty - 2, subtitle, [0.92, 0.90, 0.86]);
    this.drawText('F2', 8.5, MARGIN_X, ty - 20, metaLine, [0.941, 0.839, 0.71]);
    this.y = PAGE_H - bannerH - 28;
  }

  drawSummaryBox(lines: [string, string][]) {
    const h = 24 + lines.length * 16;
    this.ensureSpace(h + 12);
    this.drawRect(MARGIN_X, this.y - h, CONTENT_W, h, 0.969, 0.953, 0.925);
    this.drawLine(MARGIN_X, this.y, MARGIN_X + CONTENT_W, this.y, 1, 0.784, 0.643, 0.467);
    this.drawLine(MARGIN_X, this.y - h, MARGIN_X + CONTENT_W, this.y - h, 0.6, 0.867, 0.835, 0.784);
    let rowY = this.y - 20;
    for (const [k, v] of lines) {
      this.drawText('F2', 8.5, MARGIN_X + 14, rowY, k.toUpperCase(), [0.471, 0.349, 0.212]);
      this.drawText('F1', 9.5, MARGIN_X + 150, rowY, v.slice(0, 74), [0.063, 0.153, 0.169]);
      rowY -= 16;
    }
    this.y -= h + 22;
  }

  drawSectionHeading(eyebrow: string, heading: string) {
    this.ensureSpace(50);
    this.drawText('F2', 7.5, MARGIN_X, this.y, eyebrow.toUpperCase(), [0.471, 0.349, 0.212]);
    this.y -= 18;
    this.drawText('F3', 18, MARGIN_X, this.y, heading, [0.063, 0.153, 0.169]);
    this.y -= 8;
    this.drawLine(MARGIN_X, this.y, MARGIN_X + CONTENT_W, this.y, 0.7, 0.867, 0.835, 0.784);
    this.y -= 16;
  }

  drawParagraph(text: string, font: 'F1' | 'F4' = 'F1', size = 9.5, maxChars = 94, rgb: [number, number, number] = [0.22, 0.26, 0.25]) {
    const lines = wrapLines(text, maxChars);
    for (const line of lines) {
      this.ensureSpace(14);
      this.drawText(font, size, MARGIN_X, this.y, line, rgb);
      this.y -= size + 4.5;
    }
    this.y -= 5;
  }

  drawBullets(items: string[], marker = '•') {
    for (const item of items) {
      const wrapped = wrapLines(item, 88);
      this.ensureSpace(wrapped.length * 14 + 4);
      for (let i = 0; i < wrapped.length; i++) {
        if (i === 0) {
          this.drawText('F2', 9, MARGIN_X + 2, this.y, marker === '•' ? '-' : marker, [0.471, 0.349, 0.212]);
        }
        this.drawText('F1', 9.2, MARGIN_X + 14, this.y, wrapped[i], [0.15, 0.2, 0.19]);
        this.y -= 13.5;
      }
      this.y -= 2;
    }
    this.y -= 8;
  }

  drawDay(dayNum: number, title: string, description: string, note: string) {
    const descLines = wrapLines(description, 82);
    const needed = 36 + descLines.length * 13.5 + 16;
    this.ensureSpace(needed);

    const badge = `DAY ${String(dayNum).padStart(2, '0')}`;
    this.drawRect(MARGIN_X, this.y - 13, 46, 17, 0.063, 0.153, 0.169);
    this.drawText('F2', 7.5, MARGIN_X + 9, this.y - 7.5, badge, [0.941, 0.839, 0.71]);
    this.drawText('F3', 13, MARGIN_X + 58, this.y - 9, title.slice(0, 62), [0.063, 0.153, 0.169]);
    this.y -= 24;

    for (const line of descLines) {
      this.drawText('F1', 9.3, MARGIN_X + 58, this.y, line, [0.22, 0.26, 0.25]);
      this.y -= 13.5;
    }
    if (note) {
      this.drawText('F4', 8.2, MARGIN_X + 58, this.y, note, [0.39, 0.42, 0.41]);
      this.y -= 12;
    }
    this.drawLine(MARGIN_X + 58, this.y, MARGIN_X + CONTENT_W, this.y, 0.45, 0.867, 0.835, 0.784);
    this.y -= 14;
  }

  finalize(): Uint8Array {
    if (this.current.length) this.pages.push(this.current);
    const total = this.pages.length;
    const finalizedPages = this.pages.map((ops, idx) => {
      const footer = [
        `q 0.50 w 0.867 0.835 0.784 RG ${MARGIN_X.toFixed(2)} 42.00 m ${(PAGE_W - MARGIN_X).toFixed(2)} 42.00 l S Q`,
        `BT /F1 7.8 Tf 0.38 0.41 0.40 rg 1 0 0 1 ${MARGIN_X.toFixed(2)} 28.00 Tm (${sanitizePdfText('Aurelia Journeys | Sample itinerary & indicative pricing - not a confirmed booking.')}) Tj ET`,
        `BT /F2 7.8 Tf 0.063 0.153 0.169 rg 1 0 0 1 ${(PAGE_W - MARGIN_X - 58).toFixed(2)} 28.00 Tm (${sanitizePdfText(`Page ${idx + 1} of ${total}`)}) Tj ET`,
      ];
      return [...ops, ...footer].join('\n');
    });

    // Assemble PDF objects:
    // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold, 5: F3 Times-Roman, 6: F4 Times-Italic
    // 7..: Page + Content stream pairs
    const objects: string[] = [];
    const addObj = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    addObj(''); // placeholder Catalog (1)
    addObj(''); // placeholder Pages (2)
    const f1 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const f3 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
    const f4 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>');

    const pageIds: number[] = [];
    for (const stream of finalizedPages) {
      const len = new TextEncoder().encode(stream).length;
      const contentId = addObj(`<< /Length ${len} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] ` +
        `/Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R /F4 ${f4} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`,
      );
      pageIds.push(pageId);
    }

    objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    const header = '%PDF-1.4\n';
    const encoder = new TextEncoder();
    const chunks: string[] = [header];
    const offsets: number[] = [0];
    let byteCursor = encoder.encode(header).length;

    for (let i = 0; i < objects.length; i++) {
      offsets.push(byteCursor);
      const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      chunks.push(entry);
      byteCursor += encoder.encode(entry).length;
    }

    const xrefStart = byteCursor;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
    chunks.push(xref, trailer);

    return encoder.encode(chunks.join(''));
  }
}

export function buildItineraryPdfBytes(pkg: TravelPackage, destination: Destination): Uint8Array {
  const location = destination.name.toLowerCase() === destination.country.toLowerCase()
    ? destination.name
    : `${destination.name}, ${destination.country}`;
  const pdf = new PdfBuilder(`${pkg.title} - ${pkg.durationDays}D / ${pkg.durationNights}N`);

  pdf.drawHeroBanner(
    pkg.title,
    `${location}  |  ${destination.region}  |  ${pkg.type} Journey`,
    `${pkg.durationDays} DAYS / ${pkg.durationNights} NIGHTS   |   ${pkg.category.toUpperCase()}   |   FROM ${formatPdfINR(pkg.priceFromINR)} / PERSON`,
  );

  pdf.drawSummaryBox([
    ['Destination', `${location} (${destination.coordinates})`],
    ['Duration', `${pkg.durationDays} days / ${pkg.durationNights} nights`],
    ['Indicative Estimate', `${formatPdfINR(pkg.priceFromINR)} per person (illustrative sample only)`],
    ['Travel Styles', pkg.travelStyles.join(', ')],
    ['Accommodation Standard', pkg.hotelCategory],
    ['Meals & Transfers', `${pkg.mealsIncluded}  |  ${pkg.transferIncluded ? 'Private transfers included' : 'Transfers not included'}`],
    ['Flights', pkg.flightIncluded ? 'Included' : 'Not included unless explicitly stated'],
    ['Recommended Season', destination.bestTime],
  ]);

  pdf.drawSectionHeading('Journey Overview', 'A Considered Starting Point');
  pdf.drawParagraph(pkg.summary, 'F1', 10, 92);
  pdf.drawParagraph(
    'Note: This downloadable overview presents a customizable sample itinerary with illustrative INR pricing. No hotels, flights or dates are reserved. Request a tailored quotation for confirmed availability and exact pricing.',
    'F4',
    8.8,
    98,
    [0.36, 0.38, 0.37],
  );

  pdf.drawSectionHeading('Journey Highlights', 'Moments Along the Way');
  pdf.drawBullets(pkg.highlights, '+');

  pdf.drawSectionHeading('Day-by-Day Plan', 'Customizable Sample Itinerary');
  for (const day of pkg.dayWiseItinerary) {
    const mealNote = day.day === 1 ? 'Sample day | Arrival & transfer' : `Sample day | ${pkg.mealsIncluded}${day.day === pkg.durationDays ? ' | Departure transfer' : ''}`;
    pdf.drawDay(day.day, day.title, day.description, mealNote);
  }

  pdf.drawSectionHeading('Inclusions & Exclusions', 'What Is Covered');
  pdf.drawParagraph('INCLUDED IN SAMPLE ESTIMATE', 'F1', 8.2, 90, [0.137, 0.325, 0.278]);
  pdf.drawBullets(pkg.inclusions, '+');
  pdf.drawParagraph('NOT INCLUDED', 'F1', 8.2, 90, [0.471, 0.349, 0.212]);
  pdf.drawBullets(pkg.exclusions, '-');

  pdf.drawSectionHeading('Important Notes', 'Visa, Entry & Planning');
  pdf.drawParagraph(pkg.visaInformation, 'F1', 9.3, 94);
  pdf.drawParagraph(
    'Entry rules, passport validity requirements and travel advisories change periodically. Always confirm current requirements with official embassy or government immigration portals before booking airfare.',
    'F4',
    8.6,
    98,
  );
  pdf.drawParagraph(`Local planning tip: ${destination.tip}`, 'F1', 9.1, 94);

  return pdf.finalize();
}

export function getItineraryPdfFilename(pkg: TravelPackage): string {
  return `aurelia-${pkg.slug}-itinerary.pdf`;
}

export function downloadItineraryPdf(pkg: TravelPackage, destination: Destination): void {
  const bytes = buildItineraryPdfBytes(pkg, destination);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = getItineraryPdfFilename(pkg);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
