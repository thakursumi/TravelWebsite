import { describe, expect, it } from 'vitest';
import { packageRoutes, packageSpecificFaqs } from '../data/packageRoutes';
import { getDestination, packages } from '../data/travel';
import { buildItineraryPdfBytes, getItineraryPdfFilename } from './itineraryPdf';

describe('Phase 07 itinerary PDF and package metadata', () => {
  it('generates valid multi-page binary PDF-1.4 bytes for every package', () => {
    const decoder = new TextDecoder('latin1');
    for (const pkg of packages) {
      const dest = getDestination(pkg.destinationId)!;
      const bytes = buildItineraryPdfBytes(pkg, dest);
      const raw = decoder.decode(bytes);
      expect(bytes.length, `empty PDF for ${pkg.slug}`).toBeGreaterThan(2500);
      expect(raw.startsWith('%PDF-1.4\n'), `bad header for ${pkg.slug}`).toBe(true);
      expect(raw.trimEnd().endsWith('%%EOF'), `missing EOF for ${pkg.slug}`).toBe(true);
      expect(raw.includes('xref\n0 '), `missing xref for ${pkg.slug}`).toBe(true);
      expect(raw.includes(pkg.title.slice(0, 14)), `missing title for ${pkg.slug}`).toBe(true);
      expect(raw.includes('INR '), `missing INR pricing for ${pkg.slug}`).toBe(true);
      expect(raw.includes(`DAY ${String(pkg.durationDays).padStart(2, '0')}`), `missing final day for ${pkg.slug}`).toBe(true);
      expect(raw.includes('NaN'), `NaN found in PDF for ${pkg.slug}`).toBe(false);
      expect(getItineraryPdfFilename(pkg)).toBe(`aurelia-${pkg.slug}-itinerary.pdf`);
    }
  });

  it('provides ordered route stops and tailored FAQs for every single package', () => {
    for (const pkg of packages) {
      expect(packageRoutes[pkg.id]?.length, `missing route stops for ${pkg.id}`).toBeGreaterThanOrEqual(2);
      expect(packageSpecificFaqs[pkg.id]?.length, `missing package FAQ for ${pkg.id}`).toBeGreaterThanOrEqual(1);
    }
  });
});
