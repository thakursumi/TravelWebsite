import { describe, expect, it } from 'vitest';
import { articles, destinations, isRecommendedMonth, packages, travelStyles } from './travel';

describe('Aurelia travel demo content', () => {
  it('contains complete destination, package, style and journal collections', () => {
    expect(destinations.length).toBeGreaterThanOrEqual(16);
    expect(packages.length).toBeGreaterThanOrEqual(18);
    expect(travelStyles).toHaveLength(8);
    expect(articles.length).toBeGreaterThanOrEqual(6);
  });
  it('keeps route slugs unique and package relations valid', () => {
    expect(new Set(destinations.map(x => x.slug)).size).toBe(destinations.length);
    expect(new Set(packages.map(x => x.slug)).size).toBe(packages.length);
    expect(packages.every(x => destinations.some(d => d.id === x.destinationId))).toBe(true);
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
});
