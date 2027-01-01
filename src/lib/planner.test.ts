import { describe, expect, it } from 'vitest';
import { destinations, packages } from '../data/travel';
import {
  DRAFT_TTL_MS,
  getBudgetBoundsFromLabel,
  getPlannerMatchingPackages,
  PLANNER_INITIAL,
  sanitizePlannerDraft,
  serializePlannerDraft,
  UNDECIDED_DESTINATION,
  validatePlannerStep,
} from './planner';

const refDate = new Date('2027-01-15T00:00:00Z');

describe('Phase 08 planner engine and privacy-safe drafts', () => {
  it('strips contact PII when serializing and migrating drafts', () => {
    const withPii = {
      ...PLANNER_INITIAL,
      destinations: ['Bali'],
      month: '2027-06',
      fullName: 'Secret Person',
      email: 'secret@example.invalid',
      phone: '+91 98765 00000',
      consent: true,
    };
    const json = serializePlannerDraft(6, 6, withPii, refDate.getTime());
    expect(json).not.toContain('Secret Person');
    expect(json).not.toContain('secret@example.invalid');
    expect(json).not.toContain('98765');

    // Legacy v1 draft with embedded PII must still strip PII on restore
    const legacy = {
      step: 7,
      data: withPii,
    };
    const restored = sanitizePlannerDraft(legacy, destinations, refDate.getTime());
    expect(restored.data.destinations).toEqual(['Bali']);
    expect(restored.data.fullName).toBe('');
    expect(restored.data.email).toBe('');
    expect(restored.data.phone).toBe('');
    expect(restored.data.consent).toBe(false);
    expect(restored.step).toBe(6);
  });

  it('expires drafts older than 14 days and recovers from corrupt payloads', () => {
    const expired = sanitizePlannerDraft(
      { version: 2, savedAt: refDate.getTime() - DRAFT_TTL_MS - 1000, step: 2, data: { destinations: ['Bali'] } },
      destinations,
      refDate.getTime(),
    );
    expect(expired.restored).toBe(false);
    expect(expired.data.destinations).toEqual([]);

    const corrupt = sanitizePlannerDraft('not-an-object', destinations, refDate.getTime());
    expect(corrupt.step).toBe(0);
    expect(corrupt.data.destinations).toEqual([]);
  });

  it('validates every step including undecided options and past dates', () => {
    expect(validatePlannerStep(0, PLANNER_INITIAL, refDate)).toMatch(/destination/i);
    expect(validatePlannerStep(0, { ...PLANNER_INITIAL, destinations: [UNDECIDED_DESTINATION] }, refDate)).toBe('');

    expect(validatePlannerStep(1, PLANNER_INITIAL, refDate)).toMatch(/month/i);
    expect(validatePlannerStep(1, { ...PLANNER_INITIAL, month: '2026-11' }, refDate)).toMatch(/future/i);
    expect(validatePlannerStep(1, { ...PLANNER_INITIAL, month: '2027-06' }, refDate)).toBe('');
    expect(validatePlannerStep(1, { ...PLANNER_INITIAL, monthUndecided: true }, refDate)).toBe('');

    expect(validatePlannerStep(2, { ...PLANNER_INITIAL, adults: 0, departureCity: 'Mumbai' }, refDate)).toMatch(/adult/i);
    expect(validatePlannerStep(2, { ...PLANNER_INITIAL, adults: 2, departureCity: '  ' }, refDate)).toMatch(/city/i);
    expect(validatePlannerStep(2, { ...PLANNER_INITIAL, adults: 2, departureCity: 'Mumbai' }, refDate)).toBe('');

    expect(validatePlannerStep(4, PLANNER_INITIAL, refDate)).toMatch(/budget/i);
    expect(validatePlannerStep(4, { ...PLANNER_INITIAL, budget: 'Flexible / not decided yet' }, refDate)).toBe('');

    expect(validatePlannerStep(6, { ...PLANNER_INITIAL, fullName: 'A', phone: '123', email: 'bad' }, refDate)).toMatch(/name/i);
    expect(
      validatePlannerStep(
        6,
        { ...PLANNER_INITIAL, fullName: 'Aarav Rao', phone: '+91 98765 43210', email: 'aarav@example.invalid', consent: false },
        refDate,
      ),
    ).toMatch(/privacy/i);
    expect(
      validatePlannerStep(
        6,
        { ...PLANNER_INITIAL, fullName: 'Aarav Rao', phone: '+91 98765 43210', email: 'aarav@example.invalid', consent: true },
        refDate,
      ),
    ).toBe('');
  });

  it('maps budgets accurately and matches sample packages deterministically', () => {
    expect(getBudgetBoundsFromLabel('₹75,000 – ₹1.5 lakh')).toEqual([75000, 150000]);
    expect(getBudgetBoundsFromLabel('Flexible / not decided yet')).toEqual([undefined, undefined]);

    const matches = getPlannerMatchingPackages(
      { ...PLANNER_INITIAL, destinations: ['Bali'], budget: '₹75,000 – ₹1.5 lakh' },
      packages,
      destinations,
      3,
    );
    expect(matches[0]?.id).toBe('romantic-bali-escape');
  });
});
