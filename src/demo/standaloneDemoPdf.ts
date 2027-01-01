/**
 * Zero-dependency browser-side PDF 1.4 generator for standalone Demo Mode.
 * Clearly labels every downloaded sample PDF as DEMO / SIMULATED.
 */
function esc(text: string): string {
  return String(text || '')
    .replace(/₹/g, 'INR ')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function buildSimplePdf(title: string, lines: string[]): Blob {
  const ops: string[] = [
    'q 0.063 0.153 0.169 rg 0 760 595.28 81.89 re f Q',
    'BT /F2 11 Tf 0.941 0.839 0.710 rg 48 808 Td (AURELIA JOURNEYS  |  DEMO / SIMULATED DOCUMENT) Tj ET',
    `BT /F2 19 Tf 1 1 1 rg 48 782 Td (${esc(title).slice(0, 56)}) Tj ET`,
  ];
  let y = 720;
  for (const raw of lines.slice(0, 32)) {
    const clean = esc(raw).slice(0, 92);
    ops.push(`BT /F1 10.5 Tf 0.09 0.12 0.13 rg 48 ${y.toFixed(1)} Td (${clean}) Tj ET`);
    y -= 20;
  }
  ops.push('BT /F1 8.5 Tf 0.40 0.44 0.43 rg 48 44 Td (Standalone browser demo output. No real reservation, tax invoice, or financial charge.) Tj ET');

  const stream = ops.join('\n');
  const objs = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    `6 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const o of objs) {
    offsets.push(pdf.length);
    pdf += `${o}\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return new Blob([pdf], { type: 'application/pdf' });
}

export function triggerDemoPdfDownload(filename: string, title: string, lines: string[]) {
  const blob = buildSimplePdf(title, lines);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
