import { describe, expect, it } from 'vitest';
import { destinationExtras } from './destinationExtras';
import { articles, destinations, isRecommendedMonth, packages, travelStyles } from './travel';

describe('Aurelia travel demo content', () => {
  it('contains complete destination, package, style and journal collections', () => {
    expect(destinations.length).toBeGreaterThanOrEqual(16);
    expect(packages.length).toBeGreaterThanOrEqual(18);
    expect(travelStyles).toHaveLength(8);
    expect(articles.length).toBeGreaterThanOrEqual(6);
  });
  it('keeps route slugs unique, Santorini mapped to Greece, and galleries deduplicated', () => {
    expect(new Set(destinations.map(x => x.slug)).size).toBe(destinations.length);
    expect(new Set(packages.map(x => x.slug)).size).toBe(packages.length);
    expect(packages.every(x => destinations.some(d => d.id === x.destinationId))).toBe(true);
    const santorini = packages.find(x => x.slug === 'santorini-white-and-blue');
    expect(santorini?.destinationId).toBe('santorini');
    expect(santorini?.country).toBe('Greece');
    expect(santorini?.heroImage).toBe('/images/destinations/santorini.jpg');
    expect(packages.every(x => new Set(x.gallery).size === x.gallery.length)).toBe(true);
  });
  it('has a day-by-day plan matching each stated package duration', () => {
    expect(packages.every(x => x.dayWiseItinerary.length === x.durationDays)).toBe(true);
    expect(packages.every(x => x.dayWiseItinerary.every((day, i) => day.day === i + 1))).toBe(true);
  });
  it('marks every demo price as illustrative', () => {
    expect(packages.every(x => x.samplePricing && x.currency === 'INR' && x.priceFromINR > 0)).toBe(true);
  });
  it('matches month ranges, including seasons that cross the new year', () => {
    expect(isRecommendedMonth('April – October', 'May')).toBe(true);
    expect(isRecommendedMonth('April – October', 'November')).toBe(false);
    expect(isRecommendedMonth('December – March', 'January')).toBe(true);
    expect(isRecommendedMonth('March – May · October – November', 'October')).toBe(true);
    expect(isRecommendedMonth('March – May · October – November', 'June')).toBe(false);
  });
  it('provides practical info, gallery and FAQs for every single destination', () => {
    for (const d of destinations) {
      const extra = destinationExtras[d.id];
      expect(extra, `missing destinationExtras for ${d.id}`).toBeDefined();
      expect(extra.currency.length).toBeGreaterThan(2);
      expect(extra.languages.length).toBeGreaterThan(2);
      expect(extra.entryGuidance.length).toBeGreaterThan(20);
      expect(extra.gallery.length).toBeGreaterThanOrEqual(2);
      expect(extra.faqs.length).toBeGreaterThanOrEqual(1);
    }
  });
});
