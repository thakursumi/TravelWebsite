import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { sha256 } from '../auth/crypto';
import { db } from '../database/db';
import { logLeadActivity, notifyActiveAdmins } from '../services/crmWorkflow';
import { createRazorpayOrder, fetchRazorpayPayment, getRazorpayConfig, verifyRazorpayPaymentSignature } from '../services/razorpay';
import { generateQuotationPdf } from '../services/revenuePdf';

const router = Router();
const portalReadLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many portal requests. Please try again shortly.' } });
const portalWriteLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many portal actions. Please try again shortly.' } });
router.use(portalReadLimit);
const genRef = (prefix: string) => `${prefix}-${new Date().toISOString().slice(2, 10).replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;

type ResolveQuotationResult =
  | { ok: false; error: string; status: 404 | 410 }
  | { ok: true; quotation: Record<string, unknown> };

function resolveQuotationByToken(rawToken: string): ResolveQuotationResult {
  if (!rawToken || rawToken.length < 24) return { ok: false, error: 'Invalid link.', status: 404 };
  const q = db
    .prepare(
      `SELECT q.*, c.full_name AS customer_name, c.email AS customer_email
       FROM quotations q LEFT JOIN customers c ON c.id = q.customer_id
       WHERE q.access_token_hash = ? LIMIT 1`,
    )
    .get(sha256(rawToken)) as Record<string, unknown> | undefined;
  if (!q) return { ok: false, error: 'Quotation link not found.', status: 404 };
  if (q.access_token_revoked_at) return { ok: false, error: 'This quotation link has been revoked because a newer version exists.', status: 410 };
  if (q.access_token_expires_at && Date.parse(String(q.access_token_expires_at)) < Date.now()) {
    return { ok: false, error: 'This quotation link has expired. Request an updated quote from your consultant.', status: 410 };
  }
  return { ok: true, quotation: q };
}

function isExpired(validUntil: string): boolean {
  return Boolean(validUntil && Date.parse(`${validUntil}T23:59:59Z`) < Date.now());
}

router.get('/quotations/:token', (req, res) => {
  const found = resolveQuotationByToken(req.params.token);
  if (!found.ok) return res.status(found.status).json({ error: found.error });
  const q = found.quotation;

  // Record view honestly without ever treating a view as acceptance
  if (q.status === 'sent') {
    db.prepare("UPDATE quotations SET status = 'viewed', updated_at = ? WHERE id = ?").run(new Date().toISOString(), q.id);
    q.status = 'viewed';
  }
  const booking = db.prepare('SELECT id, reference_number, booking_status, payment_status, currency, total_minor, amount_received_minor, outstanding_minor, supplier_confirmed FROM bookings WHERE quotation_id = ?').get(q.id as number) || null;
  const schedules = booking ? db.prepare('SELECT id, label, due_date, currency, expected_minor, paid_minor, status FROM payment_schedules WHERE booking_id = ? ORDER BY sort_order ASC').all((booking as { id: number }).id) : [];
  const payments = booking ? db.prepare('SELECT id, reference_number, provider, currency, received_minor, status, is_verified, receipt_number, created_at FROM payments WHERE booking_id = ? ORDER BY created_at DESC').all((booking as { id: number }).id) : [];
  const rzp = getRazorpayConfig();

  return res.json({
    quotation: {
      referenceNumber: q.reference_number,
      version: q.version,
      title: q.title,
      customerName: q.customer_name || 'Guest',
      destinations: JSON.parse(String(q.destinations_json || '[]')),
      travelStartDate: q.travel_start_date,
      travelEndDate: q.travel_end_date,
      adults: q.adults,
      children: q.children,
      itinerary: JSON.parse(String(q.itinerary_json || '[]')),
      accommodations: JSON.parse(String(q.accommodations_json || '[]')),
      transportation: q.transportation,
      experiences: JSON.parse(String(q.experiences_json || '[]')),
      inclusions: JSON.parse(String(q.inclusions_json || '[]')),
      exclusions: JSON.parse(String(q.exclusions_json || '[]')),
      currency: q.currency,
      lineItems: JSON.parse(String(q.line_items_json || '[]')),
      subtotalMinor: q.subtotal_minor,
      discountMinor: q.discount_minor,
      taxLabel: q.tax_label,
      taxRateBps: q.tax_rate_bps,
      taxMinor: q.tax_minor,
      totalMinor: q.total_minor,
      depositMinor: q.deposit_minor,
      balanceMinor: q.balance_minor,
      validUntil: q.valid_until,
      terms: q.terms,
      status: q.status,
      expired: isExpired(String(q.valid_until || '')),
      acceptedAt: q.accepted_at,
    },
    booking,
    schedules,
    payments,
    checkout: {
      configured: rzp.configured,
      mode: rzp.mode,
      keyId: rzp.configured ? rzp.keyId : null, // Public key ID only — NEVER keySecret!
    },
  });
});

router.get('/quotations/:token/pdf', (req, res) => {
  const found = resolveQuotationByToken(req.params.token);
  if (!found.ok) return res.status(found.status).json({ error: found.error });
  const q = found.quotation;
  const pdf = generateQuotationPdf({
    referenceNumber: String(q.reference_number),
    version: Number(q.version),
    title: String(q.title),
    customerName: String(q.customer_name || 'Guest'),
    destinations: JSON.parse(String(q.destinations_json || '[]')),
    travelDates: [q.travel_start_date, q.travel_end_date].filter(Boolean).join(' to '),
    travelers: `${q.adults} Adults, ${q.children} Children`,
    currency: String(q.currency),
    lineItems: JSON.parse(String(q.line_items_json || '[]')),
    subtotalMinor: Number(q.subtotal_minor),
    discountMinor: Number(q.discount_minor),
    taxLabel: String(q.tax_label || ''),
    taxRateBps: Number(q.tax_rate_bps),
    taxMinor: Number(q.tax_minor),
    totalMinor: Number(q.total_minor),
    depositMinor: Number(q.deposit_minor),
    balanceMinor: Number(q.balance_minor),
    itinerary: JSON.parse(String(q.itinerary_json || '[]')),
    inclusions: JSON.parse(String(q.inclusions_json || '[]')),
    exclusions: JSON.parse(String(q.exclusions_json || '[]')),
    validUntil: String(q.valid_until || ''),
    terms: String(q.terms || ''),
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${String(q.reference_number)}-v${Number(q.version)}.pdf"`);
  return res.send(pdf);
});

router.post('/quotations/:token/accept', portalWriteLimit, (req, res) => {
  const found = resolveQuotationByToken(req.params.token);
  if (!found.ok) return res.status(found.status).json({ error: found.error });
  const q = found.quotation;

  const parsed = z
    .object({
      version: z.number().int().positive(),
      acceptedName: z.string().trim().min(2).max(100),
      consentGiven: z.boolean().refine(Boolean, 'Please confirm acceptance of the quotation terms.'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid acceptance.' });
  if (Number(q.version) !== parsed.data.version) {
    return res.status(409).json({ error: 'This quotation was updated. Please reload and review the latest version.' });
  }
  if (isExpired(String(q.valid_until || ''))) {
    return res.status(409).json({ error: 'This quotation has expired.' });
  }
  if (q.status === 'accepted') {
    const existingBook = db.prepare('SELECT id, reference_number FROM bookings WHERE quotation_id = ?').get(q.id as number);
    return res.json({ accepted: true, booking: existingBook, alreadyAccepted: true });
  }
  if (q.status !== 'sent' && q.status !== 'viewed') {
    return res.status(409).json({ error: `Quotation cannot be accepted in status "${q.status}".` });
  }

  const acceptTx = db.transaction(() => {
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE quotations SET status = 'accepted', accepted_at = ?, accepted_version = ?, accepted_name = ?, accepted_consent = 1, updated_at = ? WHERE id = ?",
    ).run(now, Number(q.version), parsed.data.acceptedName, now, q.id);

    const bookRef = genRef('BK');
    const dests = JSON.parse(String(q.destinations_json || '[]')) as string[];
    const bRes = db
      .prepare(
        `INSERT INTO bookings (reference_number, customer_id, enquiry_ref, quotation_id, quotation_ref, quotation_version, destination, travel_start_date, travel_end_date, adults, children, itinerary_snapshot_json, currency, total_minor, amount_received_minor, refunded_minor, outstanding_minor, payment_status, booking_status, supplier_confirmed, assigned_to_user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'unpaid', 'awaiting_payment', 0, ?)`,
      )
      .run(
        bookRef, q.customer_id || null, q.enquiry_ref || null, q.id, q.reference_number, q.version,
        dests.join(', ') || 'Bespoke', q.travel_start_date, q.travel_end_date, q.adults, q.children,
        q.itinerary_json, q.currency, q.total_minor, q.total_minor, q.assigned_to_user_id || null,
      );
    const bookingId = Number(bRes.lastInsertRowid);

    const deposit = Number(q.deposit_minor);
    const balance = Number(q.balance_minor);
    if (deposit > 0 && balance > 0) {
      db.prepare("INSERT INTO payment_schedules (booking_id, label, due_date, currency, expected_minor, paid_minor, status, sort_order) VALUES (?, 'Initial deposit', ?, ?, ?, 0, 'pending', 1)").run(bookingId, q.valid_until || '', q.currency, deposit);
      db.prepare("INSERT INTO payment_schedules (booking_id, label, due_date, currency, expected_minor, paid_minor, status, sort_order) VALUES (?, 'Remaining balance', ?, ?, ?, 0, 'pending', 2)").run(bookingId, q.travel_start_date || '', q.currency, balance);
    } else {
      db.prepare("INSERT INTO payment_schedules (booking_id, label, due_date, currency, expected_minor, paid_minor, status, sort_order) VALUES (?, 'Full balance', ?, ?, ?, 0, 'pending', 1)").run(bookingId, q.valid_until || '', q.currency, Number(q.total_minor));
    }

    if (q.enquiry_ref) {
      db.prepare("UPDATE enquiries SET status = 'converted', updated_at = ? WHERE reference_number = ?").run(now, String(q.enquiry_ref));
      logLeadActivity({ enquiryRef: String(q.enquiry_ref), customerId: q.customer_id ? Number(q.customer_id) : null, eventType: 'quotation_accepted', actorType: 'customer', summary: `Accepted quotation ${String(q.reference_number)} (v${Number(q.version)}); booking ${bookRef} created (awaiting payment).` });
    }
    notifyActiveAdmins({ eventType: 'quotation_accepted', title: `Quotation accepted: ${String(q.reference_number)}`, body: `Booking ${bookRef} awaiting payment.`, entityType: 'booking', entityId: String(bookingId) });
    return { id: bookingId, referenceNumber: bookRef };
  });

  const booking = acceptTx.immediate();
  return res.status(201).json({ accepted: true, booking });
});

router.post('/quotations/:token/decline', portalWriteLimit, (req, res) => {
  const found = resolveQuotationByToken(req.params.token);
  if (!found.ok) return res.status(found.status).json({ error: found.error });
  const q = found.quotation;
  if (q.status === 'accepted' || q.status === 'cancelled') {
    return res.status(409).json({ error: `Quotation cannot be declined in status "${String(q.status)}".` });
  }
  const reason = String(req.body?.reason || '').trim().slice(0, 500);
  db.prepare("UPDATE quotations SET status = 'declined', declined_reason = ?, updated_at = ? WHERE id = ?").run(reason, new Date().toISOString(), q.id);
  if (q.enquiry_ref) logLeadActivity({ enquiryRef: String(q.enquiry_ref), customerId: q.customer_id ? Number(q.customer_id) : null, eventType: 'quotation_declined', actorType: 'customer', summary: `Declined quotation ${String(q.reference_number)}.` });
  return res.json({ declined: true });
});

router.post('/quotations/:token/request-revision', portalWriteLimit, (req, res) => {
  const found = resolveQuotationByToken(req.params.token);
  if (!found.ok) return res.status(found.status).json({ error: found.error });
  const q = found.quotation;
  const notes = String(req.body?.notes || '').trim().slice(0, 1000);
  if (notes.length < 4) return res.status(400).json({ error: 'Please describe the adjustments you would like.' });
  db.prepare('UPDATE quotations SET revision_notes = ?, updated_at = ? WHERE id = ?').run(notes, new Date().toISOString(), q.id);
  notifyActiveAdmins({ eventType: 'quotation_revision_requested', title: `Revision requested: ${String(q.reference_number)}`, body: notes.slice(0, 140), entityType: 'quotation', entityId: String(q.id) });
  return res.json({ received: true });
});

// ---- SECURE SERVER-SIDE PAYMENT ORDER CREATION ----
router.post('/bookings/:token/create-order', portalWriteLimit, async (req, res) => {
  const found = resolveQuotationByToken(req.params.token);
  if (!found.ok) return res.status(found.status).json({ error: found.error });
  const q = found.quotation;
  const booking = db.prepare('SELECT * FROM bookings WHERE quotation_id = ?').get(q.id as number) as Record<string, unknown> | undefined;
  if (!booking) return res.status(409).json({ error: 'Accept the quotation before initiating payment.' });
  if (booking.booking_status === 'cancelled') return res.status(409).json({ error: 'Cannot initiate payment for a cancelled booking.' });
  if (Number(booking.outstanding_minor) <= 0) return res.status(409).json({ error: 'Booking has no outstanding balance.' });

  // Server ALWAYS derives payable amount from trusted payment_schedules / bookings rows!
  const purpose = req.body?.purpose === 'full' ? 'full' : 'next_installment';
  let schedule: { id: number; label: string; expected_minor: number; paid_minor: number } | undefined;
  let amountMinor = Number(booking.outstanding_minor);
  if (purpose === 'next_installment') {
    schedule = db.prepare("SELECT id, label, expected_minor, paid_minor FROM payment_schedules WHERE booking_id = ? AND status != 'paid' ORDER BY sort_order ASC LIMIT 1").get(booking.id as number) as typeof schedule;
    if (schedule) amountMinor = Math.min(Number(booking.outstanding_minor), schedule.expected_minor - schedule.paid_minor);
  }
  if (amountMinor <= 0) return res.status(409).json({ error: 'No payable installment due.' });

  const cfg = getRazorpayConfig();
  if (!cfg.configured) {
    return res.status(503).json({ error: 'Online payments are not configured yet. Authorized Razorpay credentials are required.' });
  }

  // Reuse an open 'created' order for the exact same booking/schedule/amount to prevent duplicate payable orders
  const existingOrder = db
    .prepare("SELECT id, reference_number, provider, provider_order_id, expected_minor, currency FROM payments WHERE booking_id = ? AND status = 'created' AND expected_minor = ? AND COALESCE(schedule_id, 0) = ? ORDER BY created_at DESC LIMIT 1")
    .get(booking.id as number, amountMinor, schedule?.id ?? 0) as { id: number; reference_number: string; provider: string; provider_order_id: string; expected_minor: number; currency: string } | undefined;
  if (existingOrder) {
    return res.json({ orderId: existingOrder.provider_order_id, amountMinor: existingOrder.expected_minor, currency: existingOrder.currency, keyId: cfg.keyId, mode: cfg.mode, paymentRef: existingOrder.reference_number, reused: true });
  }

  try {
    const payRef = genRef('PAY');
    const order = await createRazorpayOrder({
      amountMinor,
      currency: String(booking.currency),
      receipt: payRef,
      notes: { bookingRef: String(booking.reference_number), quotationRef: String(q.reference_number) },
    });
    db.prepare(
      "INSERT INTO payments (reference_number, booking_id, schedule_id, customer_id, provider, provider_order_id, currency, expected_minor, received_minor, status, is_verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'created', 0)",
    ).run(payRef, booking.id, schedule?.id ?? null, booking.customer_id || null, order.provider, order.id, order.currency, amountMinor);
    return res.status(201).json({ orderId: order.id, amountMinor, currency: order.currency, keyId: cfg.keyId, mode: cfg.mode, paymentRef: payRef });
  } catch (err) {
    return res.status(502).json({ error: err instanceof Error ? err.message : 'Unable to create payment order.' });
  }
});

// ---- SERVER-SIDE PAYMENT VERIFICATION (HMAC-SHA256 + idempotent atomic credit) ----
export function creditVerifiedPaymentTx(params: {
  orderId: string;
  paymentId: string;
  amountMinor: number;
  currency: string;
  method?: string;
}): { status: 'credited' | 'already_credited' | 'not_found' | 'amount_mismatch'; bookingRef?: string; receiptNumber?: string } {
  const tx = db.transaction(() => {
    const p = db.prepare('SELECT * FROM payments WHERE provider_order_id = ? LIMIT 1').get(params.orderId) as Record<string, unknown> | undefined;
    if (!p) return { status: 'not_found' as const };
    if (p.status === 'captured' || p.status === 'partially_refunded' || p.status === 'refunded') {
      return { status: 'already_credited' as const, receiptNumber: String(p.receipt_number || p.reference_number) };
    }
    if (Number(p.expected_minor) !== params.amountMinor || String(p.currency) !== params.currency) {
      db.prepare("UPDATE payments SET status = 'failed', error_message = 'Amount or currency mismatch', updated_at = ? WHERE id = ?").run(new Date().toISOString(), p.id);
      return { status: 'amount_mismatch' as const };
    }

    const now = new Date().toISOString();
    const receiptNumber = genRef('RCPT');
    db.prepare(
      "UPDATE payments SET provider_payment_id = ?, received_minor = ?, status = 'captured', method = ?, is_verified = 1, receipt_number = ?, updated_at = ? WHERE id = ?",
    ).run(params.paymentId, params.amountMinor, params.method || 'razorpay', receiptNumber, now, p.id);

    if (p.schedule_id) {
      const sch = db.prepare('SELECT expected_minor, paid_minor FROM payment_schedules WHERE id = ?').get(p.schedule_id as number) as { expected_minor: number; paid_minor: number } | undefined;
      if (sch) {
        const nextPaid = Math.min(sch.expected_minor, sch.paid_minor + params.amountMinor);
        db.prepare('UPDATE payment_schedules SET paid_minor = ?, status = ? WHERE id = ?').run(nextPaid, nextPaid >= sch.expected_minor ? 'paid' : 'partially_paid', p.schedule_id);
      }
    } else {
      // Full payment clears all open schedules proportionally in order
      let rem = params.amountMinor;
      const openSch = db.prepare("SELECT id, expected_minor, paid_minor FROM payment_schedules WHERE booking_id = ? AND status != 'paid' ORDER BY sort_order ASC").all(p.booking_id as number) as { id: number; expected_minor: number; paid_minor: number }[];
      for (const s of openSch) {
        if (rem <= 0) break;
        const delta = Math.min(rem, s.expected_minor - s.paid_minor);
        const nextPaid = s.paid_minor + delta;
        db.prepare('UPDATE payment_schedules SET paid_minor = ?, status = ? WHERE id = ?').run(nextPaid, nextPaid >= s.expected_minor ? 'paid' : 'partially_paid', s.id);
        rem -= delta;
      }
    }

    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(p.booking_id as number) as Record<string, unknown>;
    const nextRec = Number(b.amount_received_minor) + params.amountMinor;
    const nextOut = Math.max(0, Number(b.total_minor) - nextRec);
    const nextPayStatus = nextOut === 0 ? 'paid' : 'partially_paid';
    // Payment received does NOT auto-confirm supplier reservation!
    const nextBookStatus = Number(b.supplier_confirmed) === 1 ? 'confirmed' : 'supplier_confirmation_pending';
    db.prepare('UPDATE bookings SET amount_received_minor = ?, outstanding_minor = ?, payment_status = ?, booking_status = ?, updated_at = ? WHERE id = ?').run(
      nextRec, nextOut, nextPayStatus, nextBookStatus, now, b.id,
    );
    if (b.enquiry_ref) {
      logLeadActivity({ enquiryRef: String(b.enquiry_ref), customerId: b.customer_id ? Number(b.customer_id) : null, eventType: 'payment_verified', actorType: 'system', summary: `Verified payment ${params.paymentId} credited against ${String(b.reference_number)} (${nextPayStatus}).` });
    }
    notifyActiveAdmins({ eventType: 'payment_verified', title: `Payment verified: ${String(b.reference_number)}`, body: `Receipt ${receiptNumber} (${nextPayStatus}).`, entityType: 'booking', entityId: String(b.id) });
    return { status: 'credited' as const, bookingRef: String(b.reference_number), receiptNumber };
  });
  return tx.immediate();
}

router.post('/bookings/:token/verify-payment', portalWriteLimit, async (req, res) => {
  const found = resolveQuotationByToken(req.params.token);
  if (!found.ok) return res.status(found.status).json({ error: found.error });

  const parsed = z
    .object({
      razorpay_order_id: z.string().trim().min(5).max(120),
      razorpay_payment_id: z.string().trim().min(5).max(120),
      razorpay_signature: z.string().trim().min(10).max(200),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Incomplete payment verification payload.' });

  const pRow = db.prepare('SELECT * FROM payments WHERE provider_order_id = ? LIMIT 1').get(parsed.data.razorpay_order_id) as Record<string, unknown> | undefined;
  if (!pRow) return res.status(404).json({ error: 'Payment order not found.' });
  const booking = db.prepare('SELECT quotation_id FROM bookings WHERE id = ?').get(pRow.booking_id as number) as { quotation_id: number } | undefined;
  if (!booking || booking.quotation_id !== found.quotation.id) {
    return res.status(403).json({ error: 'Order does not belong to this quotation.' });
  }

  const cfg = getRazorpayConfig();
  if (cfg.dryRun) {
    if (parsed.data.razorpay_signature !== 'dryrun_verified_sig') {
      return res.status(401).json({ error: 'Invalid payment signature.' });
    }
    const out = creditVerifiedPaymentTx({
      orderId: parsed.data.razorpay_order_id,
      paymentId: parsed.data.razorpay_payment_id,
      amountMinor: Number(pRow.expected_minor),
      currency: String(pRow.currency),
      method: 'dry_run_card',
    });
    return res.json({ verified: true, ...out });
  }

  if (!verifyRazorpayPaymentSignature({ orderId: parsed.data.razorpay_order_id, paymentId: parsed.data.razorpay_payment_id, signature: parsed.data.razorpay_signature, secret: cfg.keySecret })) {
    return res.status(401).json({ error: 'Payment signature verification failed.' });
  }

  try {
    const remote = await fetchRazorpayPayment(parsed.data.razorpay_payment_id);
    if (remote.order_id !== parsed.data.razorpay_order_id || remote.status !== 'captured') {
      return res.status(409).json({ error: `Payment status is "${remote.status}"; awaiting capture confirmation.` });
    }
    const out = creditVerifiedPaymentTx({ orderId: remote.order_id, paymentId: remote.id, amountMinor: remote.amount, currency: remote.currency, method: remote.method });
    if (out.status === 'amount_mismatch') return res.status(409).json({ error: 'Payment amount mismatch detected.' });
    return res.json({ verified: true, ...out });
  } catch (err) {
    return res.status(502).json({ error: err instanceof Error ? err.message : 'Unable to confirm payment with Razorpay.' });
  }
});

export default router;
