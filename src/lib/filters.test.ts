import { describe, expect, it } from 'vitest';
import { destinations, travelStyles } from '../data/travel';
import {
  formatLocation,
  getCurrentMonthISO,
  isValidFutureMonth,
  isValidPhone,
  normalizeBudgetParam,
  normalizeDestinationKindParam,
  normalizeDestinationParam,
  normalizeDurationParam,
  normalizeMonthParam,
  normalizeRegionParam,
  normalizeSortParam,
  normalizeStyleParam,
  normalizeTypeParam,
  pluralize,
  safeDestinationHref,
  safeStyleHref,
} from './filters';

const ALL_STYLE_IDS = travelStyles.map((s) => s.id);

describe('Phase 02 filter normalization & validation helpers', () => {
  it('normalizes destination names, slugs, IDs, and case variants to canonical IDs', () => {
    expect(normalizeDestinationParam('Bali', destinations)).toBe('bali');
    expect(normalizeDestinationParam('bali', destinations)).toBe('bali');
    expect(normalizeDestinationParam('  Amalfi Coast ', destinations)).toBe('italy');
    expect(normalizeDestinationParam('Santorini', destinations)).toBe('santorini');
    expect(normalizeDestinationParam('Greece', destinations)).toBe('santorini');
    expect(normalizeDestinationParam('New Zealand', destinations)).toBe('new-zealand');
    expect(normalizeDestinationParam('nonexistent-place', destinations)).toBe('');
  });

  it('normalizes styles, months, regions, budgets, durations, types, and sort safely', () => {
    expect(normalizeStyleParam('honeymoon', ALL_STYLE_IDS)).toBe('Honeymoon');
    expect(normalizeStyleParam('INVALID', ALL_STYLE_IDS)).toBe('');
    expect(normalizeMonthParam('december')).toBe('December');
    expect(normalizeMonthParam('Smarch')).toBe('');
    expect(normalizeRegionParam('europe', destinations)).toBe('Europe');
    expect(normalizeBudgetParam('100K-200K')).toBe('100k-200k');
    expect(normalizeBudgetParam('bogus')).toBe('');
    expect(normalizeDurationParam('WEEK')).toBe('week');
    expect(normalizeTypeParam('domestic')).toBe('Domestic');
    expect(normalizeTypeParam('unknown')).toBe('');
    expect(normalizeSortParam('LOW')).toBe('low');
    expect(normalizeSortParam('hack')).toBe('recommended');
    expect(normalizeDestinationKindParam('india')).toBe('India');
    expect(normalizeDestinationKindParam('invalid')).toBe('All destinations');
  });

  it('builds canonical destination and style URLs preserving context', () => {
    expect(safeDestinationHref('bali')).toBe('/packages?destination=bali');
    expect(safeStyleHref('Honeymoon', 'bali')).toBe('/packages?destination=bali&style=Honeymoon');
    expect(safeStyleHref('Luxury')).toBe('/packages?style=Luxury');
  });

  it('eliminates duplicated country names and pluralizes counts properly', () => {
    expect(formatLocation('Japan', 'Japan')).toBe('Japan');
    expect(formatLocation('Maldives', 'Maldives')).toBe('Maldives');
    expect(formatLocation('Bali', 'Indonesia')).toBe('Bali, Indonesia');
    expect(formatLocation('Santorini', 'Greece')).toBe('Santorini, Greece');
    expect(pluralize(1, 'place')).toBe('place');
    expect(pluralize(0, 'place')).toBe('places');
    expect(pluralize(18, 'place')).toBe('places');
    expect(pluralize(1, 'journey')).toBe('journey');
    expect(pluralize(2, 'journey')).toBe('journeys');
    expect(pluralize(1, 'child', 'children')).toBe('child');
    expect(pluralize(0, 'child', 'children')).toBe('children');
  });

  it('rejects past travel months and malformed values while allowing current/future months', () => {
    const ref = new Date(2027, 0, 15); // Jan 2027
    expect(getCurrentMonthISO(ref)).toBe('2027-01');
    expect(isValidFutureMonth('2027-01', ref)).toBe(true);
    expect(isValidFutureMonth('2027-06', ref)).toBe(true);
    expect(isValidFutureMonth('2032-01', ref)).toBe(true);
    expect(isValidFutureMonth('2026-12', ref)).toBe(false);
    expect(isValidFutureMonth('2020-01', ref)).toBe(false);
    expect(isValidFutureMonth('2040-01', ref)).toBe(false);
    expect(isValidFutureMonth('2027-13', ref)).toBe(false);
    expect(isValidFutureMonth('not-a-month', ref)).toBe(false);
  });

  it('validates international phone numbers strictly', () => {
    expect(isValidPhone('+91 98765 43210')).toBe(true);
    expect(isValidPhone('+44 (20) 7946-0958')).toBe(true);
    expect(isValidPhone('9876543210')).toBe(true);
    expect(isValidPhone('abcdefg')).toBe(false);
    expect(isValidPhone('-------')).toBe(false);
    expect(isValidPhone('12345')).toBe(false);
    expect(isValidPhone('+1 123456789012345678')).toBe(false);
  });
});
