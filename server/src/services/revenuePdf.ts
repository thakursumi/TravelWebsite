import { formatMinorCurrency } from './pricing';

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 46;
const CW = PAGE_W - M * 2;
const BOTTOM = 54;

function esc(raw: string): string {
  return String(raw ?? '')
    .replaceAll('₹', 'INR ')
    .replaceAll(/[’‘]/g, "'")
    .replaceAll(/[“”]/g, '"')
    .replaceAll(/[–—]/g, '-')
    .replaceAll('·', '|')
    .replaceAll(/[^\x20-\x7E]/g, (c) => c.normalize('NFKD').replaceAll(/[^\x20-\x7E]/g, '') || '')
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)');
}

function wrap(raw: string, maxChars: number): string[] {
  const clean = String(raw ?? '').replaceAll('₹', 'INR ').replaceAll(/[–—]/g, '-').replaceAll(/[’‘]/g, "'").replaceAll(/[^\x20-\x7E]/g, ' ');
  const words = clean.split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    if (`${cur} ${words[i]}`.length <= maxChars) cur = `${cur} ${words[i]}`;
    else { lines.push(cur); cur = words[i]; }
  }
  lines.push(cur);
  return lines;
}

class DocPdf {
  private pages: string[][] = [];
  private ops: string[] = [];
  private y = PAGE_H - 48;

  constructor(private readonly docTitle: string, private readonly footerNote: string) {
    this.nextPage(false);
  }

  rect(x: number, y: number, w: number, h: number, rgb: [number, number, number]) {
    this.ops.push(`q ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f Q`);
  }

  line(x1: number, y1: number, x2: number, y2: number, w = 0.6, rgb: [number, number, number] = [0.85, 0.82, 0.76]) {
    this.ops.push(`q ${w.toFixed(2)} w ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`);
  }

  text(font: 'F1' | 'F2' | 'F3', size: number, x: number, y: number, str: string, rgb: [number, number, number] = [0.063, 0.153, 0.169]) {
    this.ops.push(`BT /${font} ${size.toFixed(2)} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${esc(str)}) Tj ET`);
  }

  nextPage(header = true) {
    if (this.ops.length) this.pages.push(this.ops);
    this.ops = [];
    if (header) {
      this.rect(0, PAGE_H - 36, PAGE_W, 36, [0.063, 0.153, 0.169]);
      this.text('F2', 8.5, M, PAGE_H - 22, 'AURELIA JOURNEYS', [0.941, 0.839, 0.71]);
      this.text('F1', 8.5, PAGE_W - M - 180, PAGE_H - 22, this.docTitle.slice(0, 38), [0.96, 0.94, 0.9]);
      this.y = PAGE_H - 60;
    } else {
      this.y = PAGE_H - 46;
    }
  }

  yPos() { return this.y; }
  step(n: number) { this.y -= n; }

  need(h: number) {
    if (this.y - h < BOTTOM) this.nextPage(true);
  }

  banner(kicker: string, title: string, meta: string) {
    const bh = 132;
    this.rect(0, PAGE_H - bh, PAGE_W, bh, [0.063, 0.153, 0.169]);
    this.rect(0, PAGE_H - bh, PAGE_W, 4, [0.784, 0.643, 0.467]);
    this.text('F2', 8.5, M, PAGE_H - 36, kicker, [0.941, 0.839, 0.71]);
    const tlines = wrap(title, 36).slice(0, 2);
    let ty = PAGE_H - 68;
    for (const l of tlines) {
      this.text('F3', 24, M, ty, l, [0.969, 0.953, 0.925]);
      ty -= 26;
    }
    this.text('F1', 9.5, M, ty - 4, meta, [0.92, 0.9, 0.86]);
    this.y = PAGE_H - bh - 26;
  }

  section(title: string) {
    this.need(28);
    this.text('F2', 10, M, this.y, title.toUpperCase(), [0.47, 0.35, 0.21]);
    this.line(M, this.y - 5, M + CW, this.y - 5, 0.8, [0.784, 0.643, 0.467]);
    this.y -= 20;
  }

  kvBox(rows: [string, string][]) {
    const h = 16 + rows.length * 16;
    this.need(h + 10);
    this.rect(M, this.y - h + 8, CW, h, [0.969, 0.953, 0.925]);
    this.line(M, this.y - h + 8, M + CW, this.y - h + 8, 0.5);
    let ry = this.y - 8;
    for (const [k, v] of rows) {
      this.text('F2', 9, M + 12, ry, k, [0.32, 0.36, 0.35]);
      this.text('F1', 9.5, M + 150, ry, v.slice(0, 68), [0.063, 0.153, 0.169]);
      ry -= 16;
    }
    this.y -= h + 14;
  }

  paragraph(txt: string, size = 9.5) {
    for (const l of wrap(txt, 92)) {
      this.need(14);
      this.text('F1', size, M, this.y, l, [0.18, 0.22, 0.23]);
      this.y -= 13;
    }
    this.y -= 4;
  }

  build(): Buffer {
    if (this.ops.length) this.pages.push(this.ops);
    const total = this.pages.length;
    const objects: string[] = [];
    const addObj = (body: string) => { objects.push(body); return objects.length; };

    const font1 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const font2 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    const font3 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>');
    const pagesId = addObj('');
    const pageIds: number[] = [];

    for (let i = 0; i < total; i++) {
      const pageOps = [...this.pages[i]];
      pageOps.push(`q 0.5 w 0.85 0.82 0.76 RG ${M} 38 m ${M + CW} 38 l S Q`);
      pageOps.push(`BT /F1 7.6 Tf 0.4 0.43 0.42 rg 1 0 0 1 ${M} 25 Tm (${esc(this.footerNote)}) Tj ET`);
      pageOps.push(`BT /F2 7.8 Tf 0.4 0.43 0.42 rg 1 0 0 1 ${PAGE_W - M - 48} 25 Tm (Page ${i + 1} / ${total}) Tj ET`);
      const stream = pageOps.join('\n');
      const contentId = addObj(`<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream`);
      const pId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 ${font1} 0 R /F2 ${font2} 0 R /F3 ${font3} 0 R >> >> /Contents ${contentId} 0 R >>`,
      );
      pageIds.push(pId);
    }

    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${total} >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(Buffer.byteLength(pdf, 'utf8'));
      pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xrefPos = Buffer.byteLength(pdf, 'utf8');
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    return Buffer.from(pdf, 'utf8');
  }
}

export function generateQuotationPdf(q: {
  referenceNumber: string;
  version: number;
  title: string;
  customerName: string;
  destinations: string[];
  travelDates: string;
  travelers: string;
  currency: string;
  lineItems: Array<{ description: string; basis: string; quantity: number; lineTotalMinor: number; included: boolean }>;
  subtotalMinor: number;
  discountMinor: number;
  taxLabel: string;
  taxRateBps: number;
  taxMinor: number;
  totalMinor: number;
  depositMinor: number;
  balanceMinor: number;
  itinerary: Array<{ day: number; title: string; description: string }>;
  inclusions: string[];
  exclusions: string[];
  validUntil: string;
  terms: string;
}): Buffer {
  const doc = new DocPdf(q.referenceNumber, 'Aurelia Journeys | Personalized proposal subject to final supplier availability.');
  doc.banner(
    `AURELIA JOURNEYS  |  TRAVEL PROPOSAL  |  ${q.referenceNumber}  (V${q.version})`,
    q.title,
    `Prepared for ${q.customerName}  |  Valid until ${q.validUntil || 'TBD'}`,
  );
  doc.kvBox([
    ['Quotation Reference', `${q.referenceNumber} (Version ${q.version})`],
    ['Prepared For', q.customerName],
    ['Destinations', q.destinations.join(', ') || 'Bespoke'],
    ['Travel Dates / Pax', `${q.travelDates || 'Flexible'}  |  ${q.travelers}`],
  ]);

  doc.section('Pricing Breakdown');
  for (const li of q.lineItems) {
    doc.need(18);
    const label = `${li.included ? '' : '[Optional] '}${li.description} (${li.basis.replaceAll('_', ' ')}, qty ${li.quantity})`;
    doc.text('F1', 9, M, doc.yPos(), label.slice(0, 62));
    doc.text('F2', 9, PAGE_W - M - 108, doc.yPos(), formatMinorCurrency(li.lineTotalMinor, q.currency));
    doc.step(15);
  }
  doc.line(M, doc.yPos() + 4, M + CW, doc.yPos() + 4, 0.5);
  doc.step(8);

  const summaryRows: [string, string][] = [
    ['Subtotal', formatMinorCurrency(q.subtotalMinor, q.currency)],
    ...(q.discountMinor > 0 ? [['Discount', `-${formatMinorCurrency(q.discountMinor, q.currency)}`] as [string, string]] : []),
    ...(q.taxRateBps > 0 ? [[`${q.taxLabel || 'Tax'} (${(q.taxRateBps / 100).toFixed(2)}%)`, formatMinorCurrency(q.taxMinor, q.currency)] as [string, string]] : []),
    ['Grand Total', formatMinorCurrency(q.totalMinor, q.currency)],
    ['Deposit Due', formatMinorCurrency(q.depositMinor, q.currency)],
    ['Remaining Balance', formatMinorCurrency(q.balanceMinor, q.currency)],
  ];
  doc.kvBox(summaryRows);

  if (q.itinerary.length) {
    doc.section('Proposed Itinerary');
    for (const d of q.itinerary) {
      doc.need(32);
      doc.text('F2', 9.5, M, doc.yPos(), `Day ${String(d.day).padStart(2, '0')} - ${d.title}`);
      doc.step(13);
      doc.paragraph(d.description, 9);
    }
  }

  if (q.inclusions.length) {
    doc.section('Inclusions');
    for (const inc of q.inclusions) doc.paragraph(`- ${inc}`, 9);
  }
  if (q.exclusions.length) {
    doc.section('Exclusions');
    for (const exc of q.exclusions) doc.paragraph(`- ${exc}`, 9);
  }
  if (q.terms) {
    doc.section('Terms & Validity');
    doc.paragraph(q.terms, 8.8);
  }
  return doc.build();
}

export function generatePaymentReceiptPdf(p: {
  receiptNumber: string;
  bookingRef: string;
  customerName: string;
  provider: string;
  providerPaymentId: string | null;
  currency: string;
  receivedMinor: number;
  status: string;
  isVerified: boolean;
  paidAt: string;
}): Buffer {
  const heading = p.isVerified ? 'PAYMENT RECEIPT' : 'OFFLINE PAYMENT ACKNOWLEDGEMENT';
  const doc = new DocPdf(p.receiptNumber, p.isVerified ? 'Provider-verified payment receipt — not a GST invoice.' : 'Manual offline acknowledgement — not provider-verified.');
  doc.banner(`AURELIA JOURNEYS  |  ${heading}`, p.receiptNumber, `Booking ${p.bookingRef}  |  ${p.paidAt.slice(0, 10)}`);
  doc.kvBox([
    ['Document Reference', p.receiptNumber],
    ['Booking Reference', p.bookingRef],
    ['Customer', p.customerName],
    ['Verification', p.isVerified ? `Verified (${p.provider})` : `Offline manual record (${p.provider})`],
    ['Provider Payment ID', p.providerPaymentId || 'N/A'],
    ['Amount Received', formatMinorCurrency(p.receivedMinor, p.currency)],
    ['Status', p.status.toUpperCase()],
  ]);
  doc.paragraph('Note: This document confirms recorded payment funds only. Formal tax invoices are issued only once verified business tax registration (e.g., GSTIN) is configured.');
  return doc.build();
}

export function generateBookingDocumentPdf(b: {
  referenceNumber: string;
  quotationRef: string;
  customerName: string;
  destination: string;
  travelDates: string;
  travelers: string;
  currency: string;
  totalMinor: number;
  receivedMinor: number;
  outstandingMinor: number;
  bookingStatus: string;
  supplierConfirmed: boolean;
  itinerary: Array<{ day: number; title: string; description: string }>;
}): Buffer {
  const isConfirmed = b.bookingStatus === 'confirmed' && b.supplierConfirmed;
  const label = isConfirmed ? 'CONFIRMED BOOKING SUMMARY' : 'PROVISIONAL BOOKING — SUPPLIER CONFIRMATION PENDING';
  const doc = new DocPdf(b.referenceNumber, label);
  doc.banner(`AURELIA JOURNEYS  |  ${label}`, b.referenceNumber, `${b.destination}  |  ${b.travelDates || 'Flexible'}`);
  doc.kvBox([
    ['Booking Reference', b.referenceNumber],
    ['Approved Quotation', b.quotationRef],
    ['Traveller', b.customerName],
    ['Booking Status', b.bookingStatus.replaceAll('_', ' ').toUpperCase()],
    ['Supplier Confirmation', b.supplierConfirmed ? 'CONFIRMED' : 'PENDING'],
    ['Total Payable', formatMinorCurrency(b.totalMinor, b.currency)],
    ['Amount Received', formatMinorCurrency(b.receivedMinor, b.currency)],
    ['Outstanding Balance', formatMinorCurrency(b.outstandingMinor, b.currency)],
  ]);
  if (b.itinerary.length) {
    doc.section('Itinerary Snapshot');
    for (const d of b.itinerary) {
      doc.need(28);
      doc.text('F2', 9.5, M, (doc as unknown as { yPos(): number }).yPos(), `Day ${String(d.day).padStart(2, '0')} — ${d.title}`);
      (doc as unknown as { step(n: number): void }).step(13);
      doc.paragraph(d.description, 9);
    }
  }
  return doc.build();
}
