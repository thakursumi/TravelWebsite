import type { Destination, TravelPackage } from '../types';
import { isRecommendedMonth } from '../data/travel';
import type { SortOption } from './filters';

export interface PackageFilterState {
  q: string;
  destination: string;
  region: string;
  type: string;
  style: string;
  budget: string;
  minPrice: number | null;
  maxPrice: number | null;
  duration: string;
  month: string;
  sort: SortOption;
}

export const EMPTY_PACKAGE_FILTERS: PackageFilterState = {
  q: '',
  destination: '',
  region: '',
  type: '',
  style: '',
  budget: '',
  minPrice: null,
  maxPrice: null,
  duration: '',
  month: '',
  sort: 'recommended',
};

function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘'.,:&–—/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildPackageSearchText(pkg: TravelPackage, destination?: Destination): string {
  return normalizeText(
    [
      pkg.title,
      destination?.name || '',
      pkg.country,
      pkg.region,
      pkg.type,
      pkg.category,
      pkg.travelStyles.join(' '),
      pkg.summary,
      pkg.highlights.join(' '),
      pkg.inclusions.join(' '),
      pkg.hotelCategory,
      pkg.mealsIncluded,
      ...(destination?.experiences || []),
      ...pkg.dayWiseItinerary.map((d) => `${d.title} ${d.description}`),
    ].join(' '),
  );
}

/**
 * Multi-token AND search with lightweight single-character typo tolerance
 * for terms of length >= 5 so minor spelling slips still discover journeys.
 */
export function matchesPackageSearch(
  pkg: TravelPackage,
  destination: Destination | undefined,
  rawQuery: string,
): boolean {
  const normalized = normalizeText(rawQuery);
  if (!normalized) return true;
  const haystack = buildPackageSearchText(pkg, destination);
  if (haystack.includes(normalized)) return true;

  const tokens = normalized.split(' ').filter(Boolean);
  const words = haystack.split(' ');
  return tokens.every((token) => {
    if (haystack.includes(token)) return true;
    if (token.length < 5) return false;
    return words.some((word) => word.length >= 4 && levenshtein(token, word) <= 1);
  });
}

export function getPackagePriceBounds(allPackages: TravelPackage[]): { min: number; max: number } {
  if (!allPackages.length) return { min: 0, max: 0 };
  const prices = allPackages.map((p) => p.priceFromINR);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function filterAndSortPackages(
  allPackages: TravelPackage[],
  allDestinations: Destination[],
  state: PackageFilterState,
): TravelPackage[] {
  const destMap = new Map(allDestinations.map((d) => [d.id, d]));
  const hasCustomMin = state.minPrice !== null;
  const hasCustomMax = state.maxPrice !== null;
  const effectiveMin = hasCustomMin && hasCustomMax && state.minPrice! > state.maxPrice! ? state.maxPrice : state.minPrice;
  const effectiveMax = hasCustomMin && hasCustomMax && state.minPrice! > state.maxPrice! ? state.minPrice : state.maxPrice;

  const filtered = allPackages.filter((pkg) => {
    const dest = destMap.get(pkg.destinationId);
    if (state.q.trim() && !matchesPackageSearch(pkg, dest, state.q)) return false;
    if (state.destination && pkg.destinationId !== state.destination) return false;
    if (state.region && pkg.region !== state.region) return false;
    if (state.type && pkg.type !== state.type) return false;
    if (state.style && !pkg.travelStyles.includes(state.style as TravelPackage['category']) && pkg.category !== state.style) return false;
    if (effectiveMin !== null && pkg.priceFromINR < effectiveMin) return false;
    if (effectiveMax !== null && pkg.priceFromINR > effectiveMax) return false;
    if (!hasCustomMin && !hasCustomMax) {
      if (state.budget === 'under-100k' && pkg.priceFromINR >= 100000) return false;
      if (state.budget === '100k-200k' && (pkg.priceFromINR < 100000 || pkg.priceFromINR > 200000)) return false;
      if (state.budget === 'over-200k' && pkg.priceFromINR <= 200000) return false;
    }
    if (state.duration === 'short' && pkg.durationDays > 5) return false;
    if (state.duration === 'week' && (pkg.durationDays < 6 || pkg.durationDays > 8)) return false;
    if (state.duration === 'long' && pkg.durationDays < 9) return false;
    if (state.month && !isRecommendedMonth(dest?.bestTime || '', state.month)) return false;
    return true;
  });

  const sorted = [...filtered];
  const orderMap = new Map(allPackages.map((p, idx) => [p.id, idx]));
  switch (state.sort) {
    case 'low':
      sorted.sort((a, b) => a.priceFromINR - b.priceFromINR || a.title.localeCompare(b.title));
      break;
    case 'high':
      sorted.sort((a, b) => b.priceFromINR - a.priceFromINR || a.title.localeCompare(b.title));
      break;
    case 'duration':
      sorted.sort((a, b) => a.durationDays - b.durationDays || a.priceFromINR - b.priceFromINR);
      break;
    case 'duration-desc':
      sorted.sort((a, b) => b.durationDays - a.durationDays || a.priceFromINR - b.priceFromINR);
      break;
    case 'alpha':
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'recommended':
    default:
      sorted.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0),
      );
      break;
  }
  return sorted;
}

export interface SearchSuggestion {
  label: string;
  meta: string;
  type: 'package' | 'destination' | 'style';
  value: string;
  href?: string;
}

export function getPackageSearchSuggestions(
  rawQuery: string,
  allPackages: TravelPackage[],
  allDestinations: Destination[],
  styles: { id: string; title: string }[],
): SearchSuggestion[] {
  const q = normalizeText(rawQuery);
  if (!q) {
    return [
      ...allDestinations.slice(0, 3).map((d) => ({ label: d.name, meta: 'Destination', type: 'destination' as const, value: d.name })),
      ...allPackages.slice(0, 3).map((p) => ({ label: p.title, meta: 'Journey', type: 'package' as const, value: p.title, href: `/packages/${p.slug}` })),
    ];
  }

  const destMap = new Map(allDestinations.map((d) => [d.id, d]));
  const items: SearchSuggestion[] = [];
  for (const d of allDestinations) {
    if (normalizeText(`${d.name} ${d.country} ${d.region}`).includes(q)) {
      items.push({ label: d.name, meta: `${d.region} · Destination`, type: 'destination', value: d.name });
    }
  }
  for (const s of styles) {
    if (normalizeText(`${s.id} ${s.title}`).includes(q)) {
      items.push({ label: s.title, meta: 'Travel style', type: 'style', value: s.id });
    }
  }
  for (const p of allPackages) {
    if (matchesPackageSearch(p, destMap.get(p.destinationId), rawQuery)) {
      items.push({
        label: p.title,
        meta: `${p.country} · ${p.durationDays} days`,
        type: 'package',
        value: p.title,
        href: `/packages/${p.slug}`,
      });
    }
  }
  return items.slice(0, 7);
}

/**
 * Deterministic rule-based similarity scoring (not AI):
 * overlapping styles (+3 each), same region (+2), comparable price ±35% (+2),
 * comparable duration ±2 days (+1).
 */
export function getSimilarPackages(
  seedPackages: TravelPackage[],
  allPackages: TravelPackage[],
  limit = 3,
): TravelPackage[] {
  if (!seedPackages.length) return [];
  const seedIds = new Set(seedPackages.map((p) => p.id));
  const seedStyles = new Set(seedPackages.flatMap((p) => p.travelStyles));
  const seedRegions = new Set(seedPackages.map((p) => p.region));
  const avgPrice = seedPackages.reduce((acc, p) => acc + p.priceFromINR, 0) / seedPackages.length;
  const avgDays = seedPackages.reduce((acc, p) => acc + p.durationDays, 0) / seedPackages.length;

  return allPackages
    .filter((p) => !seedIds.has(p.id))
    .map((p) => {
      let score = 0;
      score += p.travelStyles.filter((s) => seedStyles.has(s)).length * 3;
      if (seedRegions.has(p.region)) score += 2;
      if (Math.abs(p.priceFromINR - avgPrice) / avgPrice <= 0.35) score += 2;
      if (Math.abs(p.durationDays - avgDays) <= 2) score += 1;
      return { pkg: p, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || Number(b.pkg.featured) - Number(a.pkg.featured) || a.pkg.priceFromINR - b.pkg.priceFromINR)
    .slice(0, limit)
    .map((entry) => entry.pkg);
}

export interface RecoveryAction {
  key: keyof PackageFilterState | 'budget-range';
  label: string;
  count: number;
  patch: Partial<PackageFilterState>;
}

export function getSmartEmptyRecoveryActions(
  allPackages: TravelPackage[],
  allDestinations: Destination[],
  state: PackageFilterState,
): RecoveryAction[] {
  const candidates: { key: RecoveryAction['key']; label: string; active: boolean; patch: Partial<PackageFilterState> }[] = [
    { key: 'q', label: `Remove search "${state.q.trim()}"`, active: Boolean(state.q.trim()), patch: { q: '' } },
    { key: 'destination', label: 'Any destination', active: Boolean(state.destination), patch: { destination: '' } },
    { key: 'style', label: `Remove ${state.style} style`, active: Boolean(state.style), patch: { style: '' } },
    { key: 'month', label: `Remove ${state.month} season`, active: Boolean(state.month), patch: { month: '' } },
    { key: 'budget-range', label: 'Broaden budget range', active: Boolean(state.budget || state.minPrice !== null || state.maxPrice !== null), patch: { budget: '', minPrice: null, maxPrice: null } },
    { key: 'duration', label: 'Any trip length', active: Boolean(state.duration), patch: { duration: '' } },
    { key: 'region', label: 'Any region', active: Boolean(state.region), patch: { region: '' } },
    { key: 'type', label: 'Domestic & international', active: Boolean(state.type), patch: { type: '' } },
  ];

  return candidates
    .filter((c) => c.active)
    .map((c) => ({
      key: c.key,
      label: c.label,
      patch: c.patch,
      count: filterAndSortPackages(allPackages, allDestinations, { ...state, ...c.patch }).length,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}
