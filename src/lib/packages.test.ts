import { describe, expect, it } from 'vitest';
import { destinations, packages, travelStyles } from '../data/travel';
import { normalizePriceParam, normalizeSortParam } from './filters';
import {
  EMPTY_PACKAGE_FILTERS,
  filterAndSortPackages,
  getPackagePriceBounds,
  getPackageSearchSuggestions,
  getSimilarPackages,
  getSmartEmptyRecoveryActions,
  matchesPackageSearch,
} from './packages';

describe('package marketplace engine', () => {
  it('supports multi-token and highlight/itinerary search with typo tolerance', () => {
    const bali = packages.find((p) => p.id === 'romantic-bali-escape')!;
    const baliDest = destinations.find((d) => d.id === bali.destinationId);
    expect(matchesPackageSearch(bali, baliDest, 'bali villa')).toBe(true);
    expect(matchesPackageSearch(bali, baliDest, 'Campuhan')).toBe(true);
    expect(matchesPackageSearch(bali, baliDest, 'ULUwatU')).toBe(true);

    const switz = packages.find((p) => p.id === 'swiss-alpine-discovery')!;
    const switzDest = destinations.find((d) => d.id === switz.destinationId);
    expect(matchesPackageSearch(switz, switzDest, 'switzerand')).toBe(true); // 1-char typo
    expect(matchesPackageSearch(switz, switzDest, 'glacier express')).toBe(true);
    expect(matchesPackageSearch(switz, switzDest, 'maldives lagoon')).toBe(false);
  });

  it('parses and clamps price params safely', () => {
    expect(normalizePriceParam('120000')).toBe(120000);
    expect(normalizePriceParam('0')).toBe(0);
    expect(normalizePriceParam('-500')).toBeNull();
    expect(normalizePriceParam('120k')).toBeNull();
    expect(normalizePriceParam('abc')).toBeNull();
    expect(normalizePriceParam('99999999')).toBeNull();
  });

  it('handles custom min/max boundaries and swapped min > max gracefully', () => {
    const bounds = getPackagePriceBounds(packages);
    expect(bounds.min).toBe(62000);
    expect(bounds.max).toBe(325000);

    const exactMin = filterAndSortPackages(packages, destinations, {
      ...EMPTY_PACKAGE_FILTERS,
      minPrice: 62000,
      maxPrice: 62000,
    });
    expect(exactMin.map((p) => p.id)).toEqual(['goa-slow-coast']);

    const swapped = filterAndSortPackages(packages, destinations, {
      ...EMPTY_PACKAGE_FILTERS,
      minPrice: 150000,
      maxPrice: 100000,
    });
    expect(swapped.every((p) => p.priceFromINR >= 100000 && p.priceFromINR <= 150000)).toBe(true);
    expect(swapped.length).toBeGreaterThan(0);
  });

  it('sorts deterministically across all 6 sort options after filtering', () => {
    expect(normalizeSortParam('duration-desc')).toBe('duration-desc');
    const base = { ...EMPTY_PACKAGE_FILTERS, type: 'International' };

    const low = filterAndSortPackages(packages, destinations, { ...base, sort: 'low' });
    expect(low[0].priceFromINR).toBeLessThanOrEqual(low[1].priceFromINR);
    expect(low[low.length - 1].priceFromINR).toBe(325000);

    const high = filterAndSortPackages(packages, destinations, { ...base, sort: 'high' });
    expect(high[0].priceFromINR).toBe(325000);
    expect(high[0].priceFromINR).toBeGreaterThanOrEqual(high[1].priceFromINR);

    const shortFirst = filterAndSortPackages(packages, destinations, { ...base, sort: 'duration' });
    expect(shortFirst[0].durationDays).toBeLessThanOrEqual(shortFirst[shortFirst.length - 1].durationDays);

    const longFirst = filterAndSortPackages(packages, destinations, { ...base, sort: 'duration-desc' });
    expect(longFirst[0].durationDays).toBe(10);
    expect(longFirst[0].durationDays).toBeGreaterThanOrEqual(longFirst[longFirst.length - 1].durationDays);

    const alpha = filterAndSortPackages(packages, destinations, { ...base, sort: 'alpha' });
    for (let i = 1; i < alpha.length; i++) {
      expect(alpha[i - 1].title.localeCompare(alpha[i].title)).toBeLessThanOrEqual(0);
    }

    const rec = filterAndSortPackages(packages, destinations, { ...base, sort: 'recommended' });
    expect(rec[0].featured).toBe(true);
  });

  it('returns actionable recovery steps for impossible filter combinations', () => {
    const state = { ...EMPTY_PACKAGE_FILTERS, destination: 'bali', budget: 'over-200k' };
    expect(filterAndSortPackages(packages, destinations, state)).toHaveLength(0);
    const actions = getSmartEmptyRecoveryActions(packages, destinations, state);
    expect(actions.length).toBeGreaterThanOrEqual(2);
    expect(actions.every((a) => a.count > 0)).toBe(true);
  });

  it('produces non-self similar recommendations and search suggestions', () => {
    const seed = packages.find((p) => p.id === 'romantic-bali-escape')!;
    const recs = getSimilarPackages([seed], packages, 3);
    expect(recs).toHaveLength(3);
    expect(recs.some((p) => p.id === seed.id)).toBe(false);

    const suggestions = getPackageSearchSuggestions('bali', packages, destinations, travelStyles);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.some((s) => s.label === 'Bali')).toBe(true);
  });
});
