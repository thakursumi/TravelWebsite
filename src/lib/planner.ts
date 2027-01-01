import type { Destination, TravelPackage } from '../types';
import {
  EMAIL_REGEX,
  isValidFutureMonth,
  isValidPhone,
  PLANNER_BUDGET_OPTIONS,
  PLANNER_DATE_FLEXIBILITY,
  PLANNER_DURATIONS,
  PLANNER_OCCASIONS,
} from './filters';

export const DRAFT_STORAGE_KEY = 'aurelia-trip-draft';
export const DRAFT_VERSION = 2;
export const DRAFT_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
export const UNDECIDED_DESTINATION = 'Open to suggestions';

export const PLANNER_EXTENDED_BUDGETS = [
  ...PLANNER_BUDGET_OPTIONS,
  'Flexible / not decided yet',
] as const;

export const PLANNER_GROUP_TYPES = ['Solo', 'Couple', 'Family', 'Friends', 'Group'] as const;
export type PlannerGroupType = (typeof PLANNER_GROUP_TYPES)[number];

export const PLANNER_PACES = ['Unhurried', 'Balanced', 'Active'] as const;
export const PLANNER_STAY_STYLES = ['Boutique', 'Heritage', 'Resort', 'Nature retreat'] as const;
export const PLANNER_CONTACT_TIMES = ['Anytime', 'Morning', 'Afternoon', 'Evening'] as const;
export const PLANNER_CONTACT_METHODS = ['Email', 'Phone', 'WhatsApp'] as const;

export const PLANNER_MOODS = [
  'Relaxed',
  'Romantic',
  'Adventure',
  'Luxury',
  'Culture',
  'Family',
  'Wellness',
  'Wildlife',
  'Food experiences',
  'Nature',
  'Scenic journeys',
  'Group',
] as const;

export interface PlannerData {
  destinations: string[];
  month: string;
  monthUndecided: boolean;
  dateFlexibility: string;
  travelDuration: string;
  groupType: PlannerGroupType;
  adults: number;
  children: number;
  occasion: string;
  departureCity: string;
  styles: string[];
  pace: string;
  stayStyle: string;
  budget: string;
  notes: string;
  // PII fields kept strictly in session memory — never written to localStorage drafts
  fullName: string;
  phone: string;
  email: string;
  contactMethod: 'Email' | 'Phone' | 'WhatsApp';
  preferredTime: string;
  whatsapp: boolean;
  consent: boolean;
}

export const PLANNER_INITIAL: PlannerData = {
  destinations: [],
  month: '',
  monthUndecided: false,
  dateFlexibility: 'Flexible by a few days',
  travelDuration: '',
  groupType: 'Couple',
  adults: 2,
  children: 0,
  occasion: '',
  departureCity: '',
  styles: [],
  pace: '',
  stayStyle: '',
  budget: '',
  notes: '',
  fullName: '',
  phone: '',
  email: '',
  contactMethod: 'Email',
  preferredTime: 'Anytime',
  whatsapp: false,
  consent: false,
};

export interface PlannerDraftResult {
  step: number;
  maxReachedStep: number;
  data: PlannerData;
  restored: boolean;
  savedAt: number | null;
}

const VALID_MOODS = new Set<string>(PLANNER_MOODS);
const VALID_BUDGETS = new Set<string>(PLANNER_EXTENDED_BUDGETS);
const VALID_FLEX = new Set<string>(PLANNER_DATE_FLEXIBILITY);
const VALID_DURATIONS = new Set<string>(PLANNER_DURATIONS);
const VALID_OCCASIONS = new Set<string>(PLANNER_OCCASIONS);
const VALID_GROUPS = new Set<string>(PLANNER_GROUP_TYPES);
const VALID_PACES = new Set<string>(PLANNER_PACES);
const VALID_STAYS = new Set<string>(PLANNER_STAY_STYLES);

export function sanitizePlannerDraft(
  raw: unknown,
  allDestinations: Destination[],
  nowMs = Date.now(),
): PlannerDraftResult {
  const empty: PlannerDraftResult = { step: 0, maxReachedStep: 0, data: { ...PLANNER_INITIAL }, restored: false, savedAt: null };
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;

  // Expire drafts older than DRAFT_TTL_MS when savedAt timestamp is present
  const savedAt = typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt) ? obj.savedAt : null;
  if (savedAt !== null && nowMs - savedAt > DRAFT_TTL_MS) return empty;

  const source = obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : obj;
  const validDestNames = new Set([...allDestinations.map((d) => d.name), UNDECIDED_DESTINATION]);
  const rawStep = typeof obj.step === 'number' && Number.isInteger(obj.step) ? Math.min(7, Math.max(0, obj.step)) : 0;
  const rawMax = typeof obj.maxReachedStep === 'number' && Number.isInteger(obj.maxReachedStep)
    ? Math.min(7, Math.max(rawStep, obj.maxReachedStep))
    : rawStep;

  // Never restore contact PII (fullName/email/phone) even when migrating legacy v1 drafts
  const dests = Array.isArray(source.destinations)
    ? Array.from(new Set(source.destinations.filter((x): x is string => typeof x === 'string' && validDestNames.has(x))))
    : [];
  const styles = Array.isArray(source.styles)
    ? Array.from(new Set(source.styles.filter((x): x is string => typeof x === 'string' && VALID_MOODS.has(x))))
    : [];
  const adults = typeof source.adults === 'number' && Number.isInteger(source.adults) ? Math.min(20, Math.max(1, source.adults)) : 2;
  const children = typeof source.children === 'number' && Number.isInteger(source.children) ? Math.min(20, Math.max(0, source.children)) : 0;
  const month = typeof source.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(source.month) ? source.month : '';
  const str = (key: string, max: number) => (typeof source[key] === 'string' ? (source[key] as string).slice(0, max) : '');

  // If draft stopped at step 6 or 7 without session PII, return user safely to step 6 so they can enter contact info
  const safeStep = Math.min(rawStep, 6);

  const hasContent = dests.length > 0 || Boolean(month) || styles.length > 0 || Boolean(str('notes', 3000));
  return {
    step: safeStep,
    maxReachedStep: Math.min(rawMax, 6),
    restored: hasContent,
    savedAt,
    data: {
      ...PLANNER_INITIAL,
      destinations: dests,
      month,
      monthUndecided: Boolean(source.monthUndecided),
      dateFlexibility: typeof source.dateFlexibility === 'string' && VALID_FLEX.has(source.dateFlexibility) ? source.dateFlexibility : PLANNER_INITIAL.dateFlexibility,
      travelDuration: typeof source.travelDuration === 'string' && VALID_DURATIONS.has(source.travelDuration) ? source.travelDuration : '',
      groupType: typeof source.groupType === 'string' && VALID_GROUPS.has(source.groupType) ? (source.groupType as PlannerGroupType) : 'Couple',
      adults,
      children,
      occasion: typeof source.occasion === 'string' && VALID_OCCASIONS.has(source.occasion) ? source.occasion : '',
      departureCity: str('departureCity', 100),
      styles,
      pace: typeof source.pace === 'string' && VALID_PACES.has(source.pace) ? source.pace : '',
      stayStyle: typeof source.stayStyle === 'string' && VALID_STAYS.has(source.stayStyle) ? source.stayStyle : '',
      budget: typeof source.budget === 'string' && VALID_BUDGETS.has(source.budget) ? source.budget : '',
      notes: str('notes', 3000),
      // Explicitly cleared on restore for privacy
      fullName: '',
      email: '',
      phone: '',
      consent: false,
    },
  };
}

export function serializePlannerDraft(step: number, maxReachedStep: number, data: PlannerData, nowMs = Date.now()) {
  // Strip PII fields before persisting to localStorage
  const { fullName: _n, email: _e, phone: _p, consent: _c, whatsapp: _w, ...nonPii } = data;
  return JSON.stringify({
    version: DRAFT_VERSION,
    savedAt: nowMs,
    step: Math.min(step, 6),
    maxReachedStep: Math.min(maxReachedStep, 6),
    data: nonPii,
  });
}

export function loadPlannerDraft(allDestinations: Destination[]): PlannerDraftResult {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { step: 0, maxReachedStep: 0, data: { ...PLANNER_INITIAL }, restored: false, savedAt: null };
    return sanitizePlannerDraft(JSON.parse(raw), allDestinations);
  } catch {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    return { step: 0, maxReachedStep: 0, data: { ...PLANNER_INITIAL }, restored: false, savedAt: null };
  }
}

export function clearPlannerDraft() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
}

export function getBudgetBoundsFromLabel(label: string): [number | undefined, number | undefined] {
  const map: Record<string, [number | undefined, number | undefined]> = {
    'Under ₹75,000': [undefined, 75000],
    '₹75,000 – ₹1.5 lakh': [75000, 150000],
    '₹1.5 – ₹3 lakh': [150000, 300000],
    '₹3 – ₹5 lakh': [300000, 500000],
    '₹5 lakh +': [500000, undefined],
    'Flexible / not decided yet': [undefined, undefined],
  };
  return map[label] || [undefined, undefined];
}

export function validatePlannerStep(step: number, data: PlannerData, referenceDate = new Date()): string {
  if (step === 0) {
    if (!data.destinations.length) return 'Choose at least one destination, or select “Open to suggestions”.';
  }
  if (step === 1) {
    if (!data.monthUndecided) {
      if (!data.month) return 'Choose a preferred travel month, or select “Still deciding on dates”.';
      if (!isValidFutureMonth(data.month, referenceDate)) return 'Please choose the current month or a future travel month (within 5 years).';
    }
  }
  if (step === 2) {
    if (!Number.isInteger(data.adults) || data.adults < 1 || data.adults > 20) return 'Please choose between 1 and 20 adults.';
    if (!Number.isInteger(data.children) || data.children < 0 || data.children > 20) return 'Please choose between 0 and 20 children.';
    if (!data.departureCity.trim()) return 'Please enter your departure city.';
  }
  if (step === 4) {
    if (!data.budget || !VALID_BUDGETS.has(data.budget)) return 'Choose an indicative budget range, or select flexible.';
  }
  if (step === 5) {
    if (data.notes.length > 3000) return 'Notes must be 3,000 characters or fewer.';
  }
  if (step === 6) {
    const cleanName = data.fullName.trim();
    const cleanEmail = data.email.trim();
    const cleanPhone = data.phone.trim();
    if (cleanName.length < 2 || cleanName.length > 100) return 'Please enter your full name (2–100 characters).';
    if (!isValidPhone(cleanPhone)) return 'Please enter a valid international phone number (7–15 digits).';
    if (!EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 254) return 'Please enter a valid email address.';
    if (!data.consent) return 'Please agree to the privacy note to continue.';
  }
  return '';
}

/**
 * Deterministic matching of sample packages against selected destinations & budget
 * (explicitly rule-based, not AI personalization).
 */
export function getPlannerMatchingPackages(
  data: PlannerData,
  allPackages: TravelPackage[],
  allDestinations: Destination[],
  limit = 3,
): TravelPackage[] {
  const [minB, maxB] = getBudgetBoundsFromLabel(data.budget);
  const selectedIds = new Set(
    data.destinations
      .map((name) => allDestinations.find((d) => d.name === name)?.id)
      .filter((id): id is string => Boolean(id)),
  );

  return allPackages
    .map((pkg) => {
      let score = 0;
      if (selectedIds.size > 0 && selectedIds.has(pkg.destinationId)) score += 5;
      if (minB !== undefined || maxB !== undefined) {
        const withinMin = minB === undefined || pkg.priceFromINR >= minB;
        const withinMax = maxB === undefined || pkg.priceFromINR <= maxB;
        if (withinMin && withinMax) score += 3;
      }
      if (data.styles.some((s) => pkg.travelStyles.includes(s as TravelPackage['category']))) score += 2;
      return { pkg, score };
    })
    .filter((entry) => entry.score >= 3)
    .sort((a, b) => b.score - a.score || Number(b.pkg.featured) - Number(a.pkg.featured) || a.pkg.priceFromINR - b.pkg.priceFromINR)
    .slice(0, limit)
    .map((entry) => entry.pkg);
}
