import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hasPermission } from '../auth/rbac';
import { computeQuotationTotals } from './pricing';
import { verifyRazorpayPaymentSignature, verifyRazorpayWebhookSignature } from './razorpay';
import { generateBookingDocumentPdf, generatePaymentReceiptPdf, generateQuotationPdf } from './revenuePdf';

describe('Phase 12 pricing, Razorpay crypto, PDFs & RBAC', () => {
  it('computes integer minor-unit quotation totals accurately without floating-point drift', () => {
    const res = computeQuotationTotals({
      adults: 2,
      children: 1,
      discountMinor: 500_00,
      taxRateBps: 500, // 5%
      depositMinor: 10000_00,
      lineItems: [
        { category: 'accommodation', description: 'Private villa (group)', basis: 'fixed_group', quantity: 1, unitAmountMinor: 50000_00, included: true },
        { category: 'activities', description: 'Day excursion', basis: 'per_person', quantity: 1, unitAmountMinor: 2500_00, included: true },
        { category: 'flights', description: 'Optional business upgrade', basis: 'fixed_group', quantity: 1, unitAmountMinor: 40000_00, included: false },
      ],
    });
    // 50000 + (3 * 2500) = 57500 INR; -500 discount = 57000; +5% tax (2850) = 59850; optional excluded
    expect(res.subtotalMinor).toBe(57500_00);
    expect(res.discountMinor).toBe(500_00);
    expect(res.taxableMinor).toBe(57000_00);
    expect(res.taxMinor).toBe(2850_00);
    expect(res.totalMinor).toBe(59850_00);
    expect(res.depositMinor).toBe(10000_00);
    expect(res.balanceMinor).toBe(49850_00);
  });

  it('rejects invalid discounts, tax rates, and excessive deposits', () => {
    const baseItem = [{ category: 'accommodation' as const, description: 'Villa', basis: 'fixed_group' as const, quantity: 1, unitAmountMinor: 1000_00, included: true }];
    expect(() => computeQuotationTotals({ lineItems: baseItem, adults: 2, children: 0, discountMinor: 2000_00, taxRateBps: 0 })).toThrow();
    expect(() => computeQuotationTotals({ lineItems: baseItem, adults: 2, children: 0, discountMinor: 0, taxRateBps: 5000 })).toThrow();
    expect(() => computeQuotationTotals({ lineItems: baseItem, adults: 2, children: 0, discountMinor: 0, taxRateBps: 0, depositMinor: 5000_00 })).toThrow();
  });

  it('verifies Razorpay payment checkout and webhook HMAC-SHA256 signatures strictly', () => {
    const secret = 'rzp_test_secret_ephemeral';
    const orderId = 'order_ABC123';
    const paymentId = 'pay_XYZ789';
    const goodSig = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: goodSig, secret })).toBe(true);
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId: 'pay_TAMPER', signature: goodSig, secret })).toBe(false);
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: goodSig, secret: '' })).toBe(false);

    const raw = Buffer.from('{"event":"payment.captured"}');
    const whSecret = 'rzp_wh_secret_ephemeral';
    const whSig = createHmac('sha256', whSecret).update(raw).digest('hex');
    expect(verifyRazorpayWebhookSignature(raw, whSig, whSecret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(Buffer.from('{"event":"tampered"}'), whSig, whSecret)).toBe(false);
  });

  it('generates valid binary PDF 1.4 documents for quotations, receipts, and provisional bookings', () => {
    const qPdf = generateQuotationPdf({
      referenceNumber: 'QT-270101-TEST',
      version: 1,
      title: 'Romantic Bali Escape',
      customerName: 'Asha Verma',
      destinations: ['Bali'],
      travelDates: '2027-05-10 to 2027-05-16',
      travelers: '2 Adults, 0 Children',
      currency: 'INR',
      lineItems: [{ description: 'Villa stay', basis: 'fixed_group', quantity: 1, lineTotalMinor: 85000_00, included: true }],
      subtotalMinor: 85000_00,
      discountMinor: 0,
      taxLabel: '',
      taxRateBps: 0,
      taxMinor: 0,
      totalMinor: 85000_00,
      depositMinor: 40000_00,
      balanceMinor: 45000_00,
      itinerary: [{ day: 1, title: 'Arrival', description: 'Private transfer to Ubud.' }],
      inclusions: ['Transfers'],
      exclusions: ['Airfare'],
      validUntil: '2027-01-15',
      terms: 'Subject to supplier confirmation.',
    });
    expect(qPdf.toString('utf8', 0, 8)).toBe('%PDF-1.4');
    expect(qPdf.toString('utf8')).toContain('%%EOF');
    expect(qPdf.toString('utf8')).toContain('QT-270101-TEST');

    const rPdf = generatePaymentReceiptPdf({
      receiptNumber: 'RCPT-001',
      bookingRef: 'BK-001',
      customerName: 'Asha Verma',
      provider: 'dry_run',
      providerPaymentId: 'pay_dry_123',
      currency: 'INR',
      receivedMinor: 40000_00,
      status: 'captured',
      isVerified: true,
      paidAt: '2027-01-01T10:00:00Z',
    });
    expect(rPdf.toString('utf8', 0, 8)).toBe('%PDF-1.4');
    expect(rPdf.toString('utf8')).toContain('PAYMENT RECEIPT');

    const bPdf = generateBookingDocumentPdf({
      referenceNumber: 'BK-001',
      quotationRef: 'QT-001',
      customerName: 'Asha Verma',
      destination: 'Bali',
      travelDates: '2027-05-10 to 2027-05-16',
      travelers: '2 Adults, 0 Children',
      currency: 'INR',
      totalMinor: 85000_00,
      receivedMinor: 40000_00,
      outstandingMinor: 45000_00,
      bookingStatus: 'supplier_confirmation_pending',
      supplierConfirmed: false,
      itinerary: [{ day: 1, title: 'Arrival', description: 'Transfer.' }],
    });
    expect(bPdf.toString('utf8')).toContain('SUPPLIER CONFIRMATION PENDING');
    expect(bPdf.toString('utf8')).not.toContain('CONFIRMED BOOKING SUMMARY');
  });

  it('enforces granular Phase 12 financial RBAC permissions', () => {
    expect(hasPermission('travel_consultant', 'quotations:write')).toBe(true);
    expect(hasPermission('travel_consultant', 'bookings:write')).toBe(true);
    expect(hasPermission('travel_consultant', 'payments:record_offline')).toBe(false);
    expect(hasPermission('travel_consultant', 'refunds:manage')).toBe(false);
    expect(hasPermission('support_staff', 'bookings:read')).toBe(true);
    expect(hasPermission('support_staff', 'quotations:write')).toBe(false);
    expect(hasPermission('analyst', 'revenue:read')).toBe(true);
    expect(hasPermission('analyst', 'refunds:manage')).toBe(false);
    expect(hasPermission('content_manager', 'revenue:read')).toBe(false);
    expect(hasPermission('admin', 'refunds:manage')).toBe(true);
    expect(hasPermission('super_admin', 'payments:record_offline')).toBe(true);
  });
});
