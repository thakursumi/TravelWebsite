import type { Destination, TravelStyle } from '../types';

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

export const BUDGET_FILTERS = ['under-100k', '100k-200k', 'over-200k'] as const;
export type BudgetFilter = (typeof BUDGET_FILTERS)[number];

export const DURATION_FILTERS = ['short', 'week', 'long'] as const;
export type DurationFilter = (typeof DURATION_FILTERS)[number];

export const PACKAGE_TYPES = ['Domestic', 'International'] as const;
export type PackageTypeFilter = (typeof PACKAGE_TYPES)[number];

export const SORT_OPTIONS = ['recommended', 'low', 'high', 'duration', 'duration-desc', 'alpha'] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const PLANNER_BUDGET_OPTIONS = [
  'Under ₹75,000',
  '₹75,000 – ₹1.5 lakh',
  '₹1.5 – ₹3 lakh',
  '₹3 – ₹5 lakh',
  '₹5 lakh +',
] as const;

export const PLANNER_DATE_FLEXIBILITY = [
  'Flexible by a few days',
  'Flexible by a week',
  'Dates are fixed',
  'Still deciding',
] as const;

export const PLANNER_DURATIONS = [
  '',
  'Long weekend · 3–4 days',
  'About a week · 5–8 days',
  'Ten days or more',
] as const;

export const PLANNER_OCCASIONS = [
  '',
  'Honeymoon',
  'Anniversary',
  'Family celebration',
  'Birthday',
  'Reunion',
  'Other special occasion',
] as const;

export const PHONE_REGEX = /^[+()\d\s.-]+$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidPhone(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 7 || trimmed.length > 24) return false;
  if (!PHONE_REGEX.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function getCurrentMonthISO(reference = new Date()): string {
  const year = reference.getFullYear();
  const month = String(reference.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getMaxMonthISO(yearsAhead = 5, reference = new Date()): string {
  const year = reference.getFullYear() + yearsAhead;
  const month = String(reference.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function isValidFutureMonth(value: string, reference = new Date()): boolean {
  const trimmed = value.trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(trimmed)) return false;
  const min = getCurrentMonthISO(reference);
  const max = getMaxMonthISO(5, reference);
  return trimmed >= min && trimmed <= max;
}

export function formatLocation(name: string, country: string): string {
  const cleanName = name.trim();
  const cleanCountry = country.trim();
  if (!cleanCountry || cleanName.toLowerCase() === cleanCountry.toLowerCase()) return cleanName;
  return `${cleanName}, ${cleanCountry}`;
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural || `${singular}s`);
}

export function normalizeDestinationParam(raw: string | null | undefined, destinations: Destination[]): string {
  const key = (raw || '').trim().toLowerCase();
  if (!key) return '';
  const exact = destinations.find(
    (d) =>
      d.id.toLowerCase() === key ||
      d.slug.toLowerCase() === key ||
      d.name.toLowerCase() === key ||
      d.country.toLowerCase() === key,
  );
  if (exact) return exact.id;
  const slugified = key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const bySlug = destinations.find((d) => d.id.toLowerCase() === slugified || d.slug.toLowerCase() === slugified);
  return bySlug ? bySlug.id : '';
}

export function normalizeRegionParam(raw: string | null | undefined, destinations: Destination[]): string {
  const key = (raw || '').trim().toLowerCase();
  if (!key || key === 'all regions') return '';
  return destinations.find((d) => d.region.toLowerCase() === key)?.region || '';
}

export function normalizeStyleParam(raw: string | null | undefined, validStyles: readonly TravelStyle[]): string {
  const key = (raw || '').trim().toLowerCase();
  if (!key) return '';
  return validStyles.find((s) => s.toLowerCase() === key) || '';
}

export function normalizeMonthParam(raw: string | null | undefined): string {
  const key = (raw || '').trim().toLowerCase();
  if (!key) return '';
  return MONTHS.find((m) => m.toLowerCase() === key) || '';
}

export function normalizeBudgetParam(raw: string | null | undefined): string {
  const key = (raw || '').trim().toLowerCase();
  return BUDGET_FILTERS.find((b) => b === key) || '';
}

export function normalizePriceParam(raw: string | null | undefined, minBound = 0, maxBound = 2000000): number | null {
  const trimmed = (raw || '').trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed < minBound || parsed > maxBound) return null;
  return parsed;
}

export function normalizeDurationParam(raw: string | null | undefined): string {
  const key = (raw || '').trim().toLowerCase();
  return DURATION_FILTERS.find((d) => d === key) || '';
}

export function normalizeTypeParam(raw: string | null | undefined): string {
  const key = (raw || '').trim().toLowerCase();
  return PACKAGE_TYPES.find((t) => t.toLowerCase() === key) || '';
}

export function normalizeSortParam(raw: string | null | undefined): SortOption {
  const key = (raw || '').trim().toLowerCase();
  return SORT_OPTIONS.find((s) => s === key) || 'recommended';
}

export function normalizeDestinationKindParam(raw: string | null | undefined): 'All destinations' | 'India' | 'International' {
  const key = (raw || '').trim().toLowerCase();
  if (key === 'india' || key === 'domestic') return 'India';
  if (key === 'international') return 'International';
  return 'All destinations';
}

export function safeDestinationHref(id: string): string {
  return `/packages?destination=${encodeURIComponent(id)}`;
}

export function safeStyleHref(style: string, destinationId?: string): string {
  const params = new URLSearchParams();
  if (destinationId) params.set('destination', destinationId);
  params.set('style', style);
  return `/packages?${params.toString()}`;
}
