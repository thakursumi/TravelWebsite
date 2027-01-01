import type { CurrencyCode } from '../database/revenueSchema';

export const LINE_ITEM_CATEGORIES = [
  'accommodation',
  'transportation',
  'sightseeing',
  'activities',
  'meals',
  'flights',
  'visa_assistance',
  'travel_support',
  'service_charge',
  'other',
] as const;

export const PRICING_BASES = [
  'per_person',
  'fixed_group',
  'per_room',
  'quantity',
  'optional_addon',
] as const;

export interface QuotationLineItem {
  category: (typeof LINE_ITEM_CATEGORIES)[number];
  description: string;
  basis: (typeof PRICING_BASES)[number];
  quantity: number;
  unitAmountMinor: number;
  included: boolean;
}

export interface ComputedLineItem extends QuotationLineItem {
  lineTotalMinor: number;
}

export interface PricingTotals {
  lineItems: ComputedLineItem[];
  subtotalMinor: number;
  discountMinor: number;
  taxableMinor: number;
  taxRateBps: number;
  taxMinor: number;
  totalMinor: number;
  depositMinor: number;
  balanceMinor: number;
}

/**
 * Pure integer minor-unit pricing engine (paise / cents).
 * Zero floating-point arithmetic is used for stored money.
 */
export function computeQuotationTotals(input: {
  lineItems: QuotationLineItem[];
  adults: number;
  children: number;
  discountMinor: number;
  taxRateBps: number;
  depositMinor?: number;
}): PricingTotals {
  if (!Number.isInteger(input.discountMinor) || input.discountMinor < 0) {
    throw new Error('Discount must be a non-negative integer in minor units.');
  }
  if (!Number.isInteger(input.taxRateBps) || input.taxRateBps < 0 || input.taxRateBps > 3000) {
    throw new Error('Tax rate must be between 0% and 30% (0–3000 basis points).');
  }

  let subtotalMinor = 0;
  const computed: ComputedLineItem[] = input.lineItems.map((item) => {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000) {
      throw new Error(`Invalid quantity for "${item.description}".`);
    }
    if (!Number.isInteger(item.unitAmountMinor) || item.unitAmountMinor < 0 || item.unitAmountMinor > 500_000_000_00) {
      throw new Error(`Invalid unit amount for "${item.description}".`);
    }
    const multiplier = item.basis === 'per_person' ? Math.max(1, input.adults + input.children) * item.quantity : item.quantity;
    const lineTotalMinor = multiplier * item.unitAmountMinor;
    if (item.included) subtotalMinor += lineTotalMinor;
    return { ...item, lineTotalMinor };
  });

  if (input.discountMinor > subtotalMinor) {
    throw new Error('Discount cannot exceed the quotation subtotal.');
  }
  const taxableMinor = subtotalMinor - input.discountMinor;
  const taxMinor = Math.round((taxableMinor * input.taxRateBps) / 10_000);
  const totalMinor = taxableMinor + taxMinor;

  const depositMinor = input.depositMinor ?? totalMinor;
  if (!Number.isInteger(depositMinor) || depositMinor < 0 || depositMinor > totalMinor) {
    throw new Error('Deposit must be between 0 and the grand total.');
  }

  return {
    lineItems: computed,
    subtotalMinor,
    discountMinor: input.discountMinor,
    taxableMinor,
    taxRateBps: input.taxRateBps,
    taxMinor,
    totalMinor,
    depositMinor,
    balanceMinor: totalMinor - depositMinor,
  };
}

export function formatMinorCurrency(minor: number, currency: CurrencyCode | string = 'INR'): string {
  const major = minor / 100;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${currency} ${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(major)}`;
}
