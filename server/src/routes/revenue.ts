import { randomBytes } from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { createOpaqueToken } from '../auth/crypto';
import { recordAudit } from '../database/audit';
import { db } from '../database/db';
import { BOOKING_STATUSES, SUPPORTED_CURRENCIES } from '../database/revenueSchema';
import { requireAuth, requirePermission } from '../middleware/auth';
import { logLeadActivity, notifyActiveAdmins } from '../services/crmWorkflow';
import { computeQuotationTotals, LINE_ITEM_CATEGORIES, PRICING_BASES } from '../services/pricing';
import { createRazorpayRefund, getRazorpayPublicStatus } from '../services/razorpay';
import { generateBookingDocumentPdf, generatePaymentReceiptPdf, generateQuotationPdf } from '../services/revenuePdf';

export function createRevenueRouter(authMw: RequestHandler = requireAuth) {
const router = Router();
router.use(authMw);

const genRef = (prefix: string) => `${prefix}-${new Date().toISOString().slice(2, 10).replaceAll('-', '')}-${randomBytes(3).toString('hex').toUpperCase()}`;

const lineItemSchema = z.object({
  category: z.enum(LINE_ITEM_CATEGORIES),
  description: z.string().trim().min(2).max(160),
  basis: z.enum(PRICING_BASES),
  quantity: z.number().int().min(1).max(1000),
  unitAmountMinor: z.number().int().min(0).max(500_000_000_00),
  included: z.boolean().default(true),
});

const itineraryDaySchema = z.object({
  day: z.number().int().min(1).max(30),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(1000),
});

const quotationSchema = z.object({
  enquiryRef: z.string().trim().max(60).optional().nullable(),
  customerId: z.number().int().positive().optional().nullable(),
  packageId: z.string().trim().max(80).optional().nullable(),
  title: z.string().trim().min(3).max(140),
  destinations: z.array(z.string().trim().min(1).max(80)).min(1).max(12),
  travelStartDate: z.string().trim().max(40).default(''),
  travelEndDate: z.string().trim().max(40).default(''),
  adults: z.number().int().min(1).max(30).default(2),
  children: z.number().int().min(0).max(30).default(0),
  itinerary: z.array(itineraryDaySchema).max(30).default([]),
  accommodations: z.array(z.string().trim().max(200)).max(15).default([]),
  transportation: z.string().trim().max(400).default(''),
  experiences: z.array(z.string().trim().max(200)).max(20).default([]),
  inclusions: z.array(z.string().trim().max(200)).max(25).default([]),
  exclusions: z.array(z.string().trim().max(200)).max(25).default([]),
  currency: z.enum(SUPPORTED_CURRENCIES).default('INR'),
  lineItems: z.array(lineItemSchema).min(1).max(40),
  discountMinor: z.number().int().min(0).default(0),
  taxLabel: z.string().trim().max(40).default(''),
  taxRateBps: z.number().int().min(0).max(3000).default(0),
  depositMinor: z.number().int().min(0).optional(),
  validUntil: z.string().trim().max(30).default(''),
  terms: z.string().trim().max(3000).default(''),
});

// ---- QUOTATIONS ----
router.get('/quotations', requirePermission('quotations:read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT q.*, c.full_name AS customer_name, c.email AS customer_email, u.full_name AS consultant_name
       FROM quotations q
       LEFT JOIN customers c ON c.id = q.customer_id
       LEFT JOIN staff_users u ON u.id = q.assigned_to_user_id
       ORDER BY q.created_at DESC LIMIT 100`,
    )
    .all();
  return res.json({ items: rows });
});

router.get('/quotations/:id', requirePermission('quotations:read'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const q = db.prepare('SELECT * FROM quotations WHERE id = ?').get(id);
  if (!q) return res.status(404).json({ error: 'Quotation not found.' });
  const versions = db.prepare('SELECT version, currency, total_minor, created_by_email, created_at FROM quotation_versions WHERE quotation_id = ? ORDER BY version DESC').all(id);
  return res.json({ quotation: q, versions });
});

router.post('/quotations', requirePermission('quotations:write'), (req, res) => {
  const parsed = quotationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quotation.' });
  const d = parsed.data;

  let customerId = d.customerId ?? null;
  if (d.enquiryRef && !customerId) {
    const enq = db.prepare('SELECT customer_id FROM enquiries WHERE reference_number = ?').get(d.enquiryRef) as { customer_id: number | null } | undefined;
    customerId = enq?.customer_id ?? null;
  }

  let totals;
  try {
    totals = computeQuotationTotals({
      lineItems: d.lineItems,
      adults: d.adults,
      children: d.children,
      discountMinor: d.discountMinor,
      taxRateBps: d.taxRateBps,
      depositMinor: d.depositMinor,
    });
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Pricing calculation error.' });
  }

  const ref = genRef('QT');
  const user = res.locals.user!;
  const r = db
    .prepare(
      `INSERT INTO quotations
       (reference_number, version, enquiry_ref, customer_id, package_id, assigned_to_user_id, title, destinations_json, travel_start_date, travel_end_date, adults, children, itinerary_json, accommodations_json, transportation, experiences_json, inclusions_json, exclusions_json, currency, line_items_json, subtotal_minor, discount_minor, tax_label, tax_rate_bps, tax_minor, total_minor, deposit_minor, balance_minor, valid_until, terms, status)
       VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
    )
    .run(
      ref, d.enquiryRef || null, customerId, d.packageId || null, user.id, d.title,
      JSON.stringify(d.destinations), d.travelStartDate, d.travelEndDate, d.adults, d.children,
      JSON.stringify(d.itinerary.map((x, i) => ({ ...x, day: i + 1 }))),
      JSON.stringify(d.accommodations), d.transportation, JSON.stringify(d.experiences),
      JSON.stringify(d.inclusions), JSON.stringify(d.exclusions), d.currency,
      JSON.stringify(totals.lineItems), totals.subtotalMinor, totals.discountMinor,
      d.taxLabel, totals.taxRateBps, totals.taxMinor, totals.totalMinor,
      totals.depositMinor, totals.balanceMinor, d.validUntil, d.terms,
    );

  const quotationId = Number(r.lastInsertRowid);
  if (d.enquiryRef) {
    logLeadActivity({ enquiryRef: d.enquiryRef, customerId, eventType: 'quotation_drafted', actorType: 'staff', actorEmail: user.email, summary: `Drafted quotation ${ref} (${d.currency} ${(totals.totalMinor / 100).toFixed(2)}).` });
  }
  recordAudit({ id: user.id, email: user.email }, 'quotation.created', 'quotation', ref, { totalMinor: totals.totalMinor, currency: d.currency }, res.locals.requestId);
  return res.status(201).json({ id: quotationId, referenceNumber: ref, version: 1, totals });
});

router.post('/quotations/:id/revise', requirePermission('quotations:write'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const cur = db.prepare('SELECT * FROM quotations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Quotation not found.' });
  if (cur.status === 'accepted' || cur.status === 'cancelled') {
    return res.status(409).json({ error: `Cannot revise quotation in status "${String(cur.status)}". Create a new quotation instead.` });
  }
  const parsed = quotationSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid revision.' });
  const d = parsed.data;

  const nextLineItems = d.lineItems ?? JSON.parse(String(cur.line_items_json || '[]'));
  const adults = d.adults ?? Number(cur.adults);
  const children = d.children ?? Number(cur.children);
  const discountMinor = d.discountMinor ?? Number(cur.discount_minor);
  const taxRateBps = d.taxRateBps ?? Number(cur.tax_rate_bps);
  const depositMinor = d.depositMinor ?? Number(cur.deposit_minor);

  let totals;
  try {
    totals = computeQuotationTotals({ lineItems: nextLineItems, adults, children, discountMinor, taxRateBps, depositMinor });
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Pricing calculation error.' });
  }

  const nextVersion = Number(cur.version) + 1;
  const user = res.locals.user!;
  const now = new Date().toISOString();

  // Preserve previous immutable snapshot before updating version
  db.prepare(
    'INSERT OR IGNORE INTO quotation_versions (quotation_id, version, snapshot_json, currency, total_minor, created_by_email) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, Number(cur.version), JSON.stringify(cur), String(cur.currency), Number(cur.total_minor), user.email);

  // Revoke any old customer portal link so customer must review the new version
  db.prepare(
    `UPDATE quotations SET version = ?, title = ?, line_items_json = ?, subtotal_minor = ?, discount_minor = ?, tax_rate_bps = ?, tax_minor = ?, total_minor = ?, deposit_minor = ?, balance_minor = ?, valid_until = ?, terms = ?, status = 'revised', access_token_revoked_at = ?, updated_at = ? WHERE id = ?`,
  ).run(
    nextVersion,
    d.title ?? cur.title,
    JSON.stringify(totals.lineItems),
    totals.subtotalMinor,
    totals.discountMinor,
    totals.taxRateBps,
    totals.taxMinor,
    totals.totalMinor,
    totals.depositMinor,
    totals.balanceMinor,
    d.validUntil ?? cur.valid_until,
    d.terms ?? cur.terms,
    now,
    now,
    id,
  );
  recordAudit({ id: user.id, email: user.email }, 'quotation.revised', 'quotation', String(cur.reference_number), { version: nextVersion }, res.locals.requestId);
  return res.json({ updated: true, id, version: nextVersion, totals });
});

router.post('/quotations/:id/publish', requirePermission('quotations:write'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const q = db.prepare('SELECT * FROM quotations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!q) return res.status(404).json({ error: 'Quotation not found.' });
  if (q.status === 'cancelled' || q.status === 'accepted') {
    return res.status(409).json({ error: `Cannot publish quotation in status "${q.status}".` });
  }

  const { token, hash } = createOpaqueToken();
  const expiresAt = q.valid_until ? new Date(`${String(q.valid_until)}T23:59:59Z`).toISOString() : new Date(Date.now() + 14 * 86400_000).toISOString();
  const user = res.locals.user!;
  const now = new Date().toISOString();

  db.prepare(
    'INSERT OR IGNORE INTO quotation_versions (quotation_id, version, snapshot_json, currency, total_minor, created_by_email) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, Number(q.version), JSON.stringify(q), String(q.currency), Number(q.total_minor), user.email);

  db.prepare(
    "UPDATE quotations SET status = 'sent', delivery_status = 'portal_link_ready', access_token_hash = ?, access_token_expires_at = ?, access_token_revoked_at = NULL, updated_at = ? WHERE id = ?",
  ).run(hash, expiresAt, now, id);

  if (q.enquiry_ref) {
    db.prepare(
      "UPDATE enquiries SET status = 'quotation_sent', updated_at = ? WHERE reference_number = ? AND status NOT IN ('converted','lost','closed','archived')",
    ).run(now, String(q.enquiry_ref));
    logLeadActivity({
      enquiryRef: String(q.enquiry_ref),
      customerId: q.customer_id ? Number(q.customer_id) : null,
      eventType: 'quotation_sent',
      actorType: 'staff',
      actorEmail: user.email,
      summary: `Published quotation ${String(q.reference_number)} (v${Number(q.version)}) with secure portal link.`,
    });
    // Workflow E: if enabled, create a follow-up task!
    const wfE = db.prepare("SELECT enabled, delay_minutes FROM automation_workflows WHERE key = 'quotation_followup_task'").get() as { enabled: number; delay_minutes: number } | undefined;
    if (wfE?.enabled) {
      const due = new Date(Date.now() + Math.max(60, wfE.delay_minutes || 1440) * 60_000).toISOString();
      db.prepare(
        "INSERT INTO crm_tasks (enquiry_ref, customer_id, assigned_to_user_id, created_by_user_id, task_type, title, priority, due_at) VALUES (?, ?, ?, ?, 'follow_up_quotation', ?, 'normal', ?)",
      ).run(String(q.enquiry_ref), q.customer_id || null, user.id, user.id, `Follow up quotation ${String(q.reference_number)}`, due);
    }
  }
  recordAudit({ id: user.id, email: user.email }, 'quotation.published', 'quotation', String(q.reference_number), { version: q.version }, res.locals.requestId);
  // Raw portal token is returned ONCE on publish and never retrievable again (only SHA-256 hash stored)
  return res.json({ published: true, id, referenceNumber: q.reference_number, portalPath: `/q/${token}`, expiresAt });
});

router.get('/quotations/:id/pdf', requirePermission('quotations:read'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const q = db.prepare('SELECT q.*, c.full_name AS customer_name FROM quotations q LEFT JOIN customers c ON c.id = q.customer_id WHERE q.id = ?').get(id) as Record<string, unknown> | undefined;
  if (!q) return res.status(404).json({ error: 'Quotation not found.' });
  const pdf = generateQuotationPdf({
    referenceNumber: String(q.reference_number),
    version: Number(q.version),
    title: String(q.title),
    customerName: String(q.customer_name || 'Valued Guest'),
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

// ---- BOOKINGS ----
router.get('/bookings', requirePermission('bookings:read'), (req, res) => {
  const status = String(req.query.status || '').trim();
  const clauses = status ? ['b.booking_status = ?'] : [];
  const params = status ? [status] : [];
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const items = db
    .prepare(
      `SELECT b.*, c.full_name AS customer_name, c.email AS customer_email, u.full_name AS consultant_name
       FROM bookings b
       LEFT JOIN customers c ON c.id = b.customer_id
       LEFT JOIN staff_users u ON u.id = b.assigned_to_user_id
       ${where} ORDER BY b.created_at DESC LIMIT 100`,
    )
    .all(...params);
  return res.json({ items });
});

router.get('/bookings/:id', requirePermission('bookings:read'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const booking = db.prepare('SELECT b.*, c.full_name AS customer_name FROM bookings b LEFT JOIN customers c ON c.id = b.customer_id WHERE b.id = ?').get(id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  const schedules = db.prepare('SELECT * FROM payment_schedules WHERE booking_id = ? ORDER BY sort_order ASC').all(id);
  const payments = db.prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC').all(id);
  const refunds = db.prepare('SELECT * FROM refunds WHERE booking_id = ? ORDER BY created_at DESC').all(id);
  return res.json({ booking, schedules, payments, refunds });
});

router.patch('/bookings/:id', requirePermission('bookings:write'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const parsed = z
    .object({
      bookingStatus: z.enum(BOOKING_STATUSES).optional(),
      supplierConfirmed: z.boolean().optional(),
      notes: z.string().trim().max(2000).optional(),
      cancellationReason: z.string().trim().max(1000).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid booking update.' });
  const cur = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Booking not found.' });

  const nextSupplier = parsed.data.supplierConfirmed !== undefined ? (parsed.data.supplierConfirmed ? 1 : 0) : Number(cur.supplier_confirmed);
  const nextStatus = parsed.data.bookingStatus ?? String(cur.booking_status);

  // Prevent reopening terminal booking states arbitrarily
  if ((cur.booking_status === 'cancelled' || cur.booking_status === 'completed') && nextStatus !== cur.booking_status) {
    return res.status(409).json({ error: `Cannot transition booking out of terminal status "${String(cur.booking_status)}".` });
  }

  // Never allow marking booking 'confirmed' until supplier confirmation is recorded!
  if (nextStatus === 'confirmed' && nextSupplier !== 1) {
    return res.status(409).json({ error: 'Booking cannot be marked Confirmed until supplier confirmation is checked.' });
  }

  db.prepare('UPDATE bookings SET booking_status = ?, supplier_confirmed = ?, notes = ?, cancellation_reason = ?, updated_at = ? WHERE id = ?').run(
    nextStatus,
    nextSupplier,
    parsed.data.notes ?? cur.notes,
    parsed.data.cancellationReason ?? cur.cancellation_reason,
    new Date().toISOString(),
    id,
  );
  const user = res.locals.user!;
  if (cur.enquiry_ref) {
    logLeadActivity({ enquiryRef: String(cur.enquiry_ref), customerId: cur.customer_id ? Number(cur.customer_id) : null, eventType: `booking_${nextStatus}`, actorType: 'staff', actorEmail: user.email, summary: `Booking ${String(cur.reference_number)} updated to ${nextStatus}.` });
  }
  recordAudit({ id: user.id, email: user.email }, 'booking.updated', 'booking', String(cur.reference_number), { nextStatus, nextSupplier }, res.locals.requestId);
  return res.json({ updated: true, id, bookingStatus: nextStatus, supplierConfirmed: Boolean(nextSupplier) });
});

router.get('/bookings/:id/pdf', requirePermission('bookings:read'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const b = db.prepare('SELECT b.*, c.full_name AS customer_name FROM bookings b LEFT JOIN customers c ON c.id = b.customer_id WHERE b.id = ?').get(id) as Record<string, unknown> | undefined;
  if (!b) return res.status(404).json({ error: 'Booking not found.' });
  const pdf = generateBookingDocumentPdf({
    referenceNumber: String(b.reference_number),
    quotationRef: String(b.quotation_ref),
    customerName: String(b.customer_name || 'Traveller'),
    destination: String(b.destination),
    travelDates: [b.travel_start_date, b.travel_end_date].filter(Boolean).join(' to '),
    travelers: `${b.adults} Adults, ${b.children} Children`,
    currency: String(b.currency),
    totalMinor: Number(b.total_minor),
    receivedMinor: Number(b.amount_received_minor),
    outstandingMinor: Number(b.outstanding_minor),
    bookingStatus: String(b.booking_status),
    supplierConfirmed: Boolean(b.supplier_confirmed),
    itinerary: JSON.parse(String(b.itinerary_snapshot_json || '[]')),
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${String(b.reference_number)}.pdf"`);
  return res.send(pdf);
});

// ---- PAYMENTS & OFFLINE MANUAL RECORDING ----
router.get('/payments', requirePermission('payments:read'), (_req, res) => {
  const items = db
    .prepare(
      `SELECT p.*, b.reference_number AS booking_ref, c.full_name AS customer_name
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       LEFT JOIN customers c ON c.id = p.customer_id
       ORDER BY p.created_at DESC LIMIT 120`,
    )
    .all();
  return res.json({ items, razorpay: getRazorpayPublicStatus() });
});

router.post('/payments/offline', requirePermission('payments:record_offline'), (req, res) => {
  const parsed = z
    .object({
      bookingId: z.number().int().positive(),
      amountMinor: z.number().int().positive(),
      method: z.string().trim().min(2).max(40).default('bank_transfer'),
      offlineNote: z.string().trim().min(4).max(300),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid offline payment.' });

  const user = res.locals.user!;
  const tx = db.transaction(() => {
    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(parsed.data.bookingId) as Record<string, unknown> | undefined;
    if (!b) throw new Error('NOT_FOUND');
    if (b.booking_status === 'cancelled') throw new Error('CANCELLED');
    if (parsed.data.amountMinor > Number(b.outstanding_minor)) throw new Error('OVERPAYMENT');
    const payRef = genRef('PAY');
    const receiptNo = genRef('ACK');
    const r = db
      .prepare(
        `INSERT INTO payments (reference_number, booking_id, customer_id, provider, currency, expected_minor, received_minor, status, method, is_verified, recorded_by_user_id, offline_note, receipt_number)
         VALUES (?, ?, ?, 'offline_manual', ?, ?, ?, 'captured', ?, 0, ?, ?, ?)`,
      )
      .run(payRef, b.id, b.customer_id || null, b.currency, parsed.data.amountMinor, parsed.data.amountMinor, parsed.data.method, user.id, parsed.data.offlineNote, receiptNo);

    const newRec = Number(b.amount_received_minor) + parsed.data.amountMinor;
    const newOut = Math.max(0, Number(b.total_minor) - newRec);
    const payStatus = newOut === 0 ? 'paid' : 'partially_paid';
    db.prepare('UPDATE bookings SET amount_received_minor = ?, outstanding_minor = ?, payment_status = ?, updated_at = ? WHERE id = ?').run(
      newRec, newOut, payStatus, new Date().toISOString(), b.id,
    );
    return { id: Number(r.lastInsertRowid), referenceNumber: payRef, receiptNumber: receiptNo, paymentStatus: payStatus };
  });

  try {
    const result = tx.immediate();
    recordAudit({ id: user.id, email: user.email }, 'payment.offline_recorded', 'payment', result.referenceNumber, { amountMinor: parsed.data.amountMinor, isVerified: false }, res.locals.requestId);
    return res.status(201).json(result);
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return res.status(404).json({ error: 'Booking not found.' });
    if (err instanceof Error && err.message === 'CANCELLED') return res.status(409).json({ error: 'Cannot record payment against a cancelled booking.' });
    if (err instanceof Error && err.message === 'OVERPAYMENT') return res.status(409).json({ error: 'Amount exceeds booking outstanding balance.' });
    throw err;
  }
});

router.get('/payments/:id/receipt.pdf', requirePermission('payments:read'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const p = db
    .prepare('SELECT p.*, b.reference_number AS booking_ref, c.full_name AS customer_name FROM payments p JOIN bookings b ON b.id = p.booking_id LEFT JOIN customers c ON c.id = p.customer_id WHERE p.id = ?')
    .get(id) as Record<string, unknown> | undefined;
  if (!p) return res.status(404).json({ error: 'Payment not found.' });
  const pdf = generatePaymentReceiptPdf({
    receiptNumber: String(p.receipt_number || p.reference_number),
    bookingRef: String(p.booking_ref),
    customerName: String(p.customer_name || 'Traveller'),
    provider: String(p.provider),
    providerPaymentId: p.provider_payment_id ? String(p.provider_payment_id) : null,
    currency: String(p.currency),
    receivedMinor: Number(p.received_minor),
    status: String(p.status),
    isVerified: Boolean(p.is_verified),
    paidAt: String(p.updated_at || p.created_at),
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${String(p.receipt_number || p.reference_number)}.pdf"`);
  return res.send(pdf);
});

// ---- REFUNDS (concurrency-safe, authorized only) ----
router.get('/refunds', requirePermission('refunds:manage'), (_req, res) => {
  const items = db.prepare('SELECT r.*, p.reference_number AS payment_ref, b.reference_number AS booking_ref FROM refunds r JOIN payments p ON p.id = r.payment_id JOIN bookings b ON b.id = r.booking_id ORDER BY r.created_at DESC LIMIT 100').all();
  return res.json({ items });
});

router.post('/refunds', requirePermission('refunds:manage'), async (req, res) => {
  const parsed = z
    .object({
      paymentId: z.number().int().positive(),
      amountMinor: z.number().int().positive(),
      reason: z.string().trim().min(4).max(300),
      idempotencyKey: z.string().trim().min(8).max(120).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid refund.' });

  const user = res.locals.user!;
  if (parsed.data.idempotencyKey) {
    const dup = db.prepare('SELECT id, reference_number, status FROM refunds WHERE idempotency_key = ?').get(parsed.data.idempotencyKey);
    if (dup) return res.json({ deduplicated: true, ...dup });
  }

  // Reserve refundable balance atomically before external provider call
  const reserveTx = db.transaction(() => {
    const p = db.prepare('SELECT * FROM payments WHERE id = ?').get(parsed.data.paymentId) as Record<string, unknown> | undefined;
    if (!p) throw new Error('NOT_FOUND');
    if (p.status !== 'captured' && p.status !== 'partially_refunded') throw new Error('NOT_REFUNDABLE_STATE');
    const refundable = Number(p.received_minor) - Number(p.refunded_minor);
    if (parsed.data.amountMinor > refundable) throw new Error('EXCEEDS_REFUNDABLE');
    const refNo = genRef('RFD');
    const r = db
      .prepare(
        "INSERT INTO refunds (reference_number, payment_id, booking_id, currency, amount_minor, reason, status, requested_by_user_id, approved_by_user_id, idempotency_key) VALUES (?, ?, ?, ?, ?, ?, 'processing', ?, ?, ?)",
      )
      .run(refNo, p.id, p.booking_id, p.currency, parsed.data.amountMinor, parsed.data.reason, user.id, user.id, parsed.data.idempotencyKey || null);
    return { refundId: Number(r.lastInsertRowid), referenceNumber: refNo, payment: p };
  });

  let reserved;
  try {
    reserved = reserveTx.immediate();
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return res.status(404).json({ error: 'Payment not found.' });
    if (err instanceof Error && err.message === 'EXCEEDS_REFUNDABLE') return res.status(409).json({ error: 'Refund exceeds remaining refundable balance.' });
    if (err instanceof Error && err.message === 'NOT_REFUNDABLE_STATE') return res.status(409).json({ error: 'Only captured payments can be refunded.' });
    throw err;
  }

  const p = reserved.payment;
  if (p.provider === 'offline_manual') {
    db.prepare("UPDATE refunds SET status = 'processed', updated_at = ? WHERE id = ?").run(new Date().toISOString(), reserved.refundId);
    applyRefundBalances(Number(p.id), Number(p.booking_id), parsed.data.amountMinor);
    return res.status(201).json({ id: reserved.refundId, referenceNumber: reserved.referenceNumber, status: 'processed', provider: 'offline_manual' });
  }

  try {
    const prov = await createRazorpayRefund({
      paymentId: String(p.provider_payment_id || ''),
      amountMinor: parsed.data.amountMinor,
      notes: { reason: parsed.data.reason, bookingId: String(p.booking_id) },
    });
    db.prepare('UPDATE refunds SET provider_refund_id = ?, status = ?, updated_at = ? WHERE id = ?').run(prov.id, prov.status, new Date().toISOString(), reserved.refundId);
    if (prov.status === 'processed') {
      applyRefundBalances(Number(p.id), Number(p.booking_id), parsed.data.amountMinor);
    }
    recordAudit({ id: user.id, email: user.email }, 'refund.created', 'refund', reserved.referenceNumber, { amountMinor: parsed.data.amountMinor, status: prov.status }, res.locals.requestId);
    return res.status(201).json({ id: reserved.refundId, referenceNumber: reserved.referenceNumber, providerRefundId: prov.id, status: prov.status });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Refund provider error';
    db.prepare("UPDATE refunds SET status = 'failed', error_message = ?, updated_at = ? WHERE id = ?").run(msg, new Date().toISOString(), reserved.refundId);
    notifyActiveAdmins({ eventType: 'refund_failed', title: `Refund failed: ${reserved.referenceNumber}`, body: msg.slice(0, 160), entityType: 'refund', entityId: reserved.referenceNumber });
    return res.status(502).json({ error: msg, referenceNumber: reserved.referenceNumber, status: 'failed' });
  }
});

// ---- REVENUE ANALYTICS (strictly per currency — never mixes INR & USD!) ----
router.get('/revenue/analytics', requirePermission('revenue:read'), (_req, res) => {
  const qByCurr = db.prepare("SELECT currency, COUNT(*) AS count, SUM(total_minor) AS quoted_minor FROM quotations WHERE status != 'cancelled' GROUP BY currency").all() as { currency: string; count: number; quoted_minor: number }[];
  const bByCurr = db.prepare("SELECT currency, COUNT(*) AS count, SUM(total_minor) AS booked_minor, SUM(amount_received_minor) AS collected_minor, SUM(refunded_minor) AS refunded_minor, SUM(outstanding_minor) AS outstanding_minor FROM bookings WHERE booking_status != 'cancelled' GROUP BY currency").all() as {
    currency: string; count: number; booked_minor: number; collected_minor: number; refunded_minor: number; outstanding_minor: number;
  }[];
  const totals = {
    quotationsTotal: (db.prepare('SELECT COUNT(*) AS c FROM quotations').get() as { c: number }).c,
    quotationsAccepted: (db.prepare("SELECT COUNT(*) AS c FROM quotations WHERE status = 'accepted'").get() as { c: number }).c,
    quotationsPending: (db.prepare("SELECT COUNT(*) AS c FROM quotations WHERE status IN ('sent','viewed','ready_for_review')").get() as { c: number }).c,
    bookingsTotal: (db.prepare('SELECT COUNT(*) AS c FROM bookings').get() as { c: number }).c,
    bookingsConfirmed: (db.prepare("SELECT COUNT(*) AS c FROM bookings WHERE booking_status = 'confirmed' AND supplier_confirmed = 1").get() as { c: number }).c,
    paymentsFailed: (db.prepare("SELECT COUNT(*) AS c FROM payments WHERE status = 'failed'").get() as { c: number }).c,
  };
  return res.json({
    totals: {
      ...totals,
      acceptanceRatePct: totals.quotationsTotal > 0 ? Math.round((totals.quotationsAccepted / totals.quotationsTotal) * 1000) / 10 : null,
    },
    quotedByCurrency: qByCurr,
    bookedByCurrency: bByCurr.map((r) => ({ ...r, net_minor: r.collected_minor - r.refunded_minor })),
    razorpay: getRazorpayPublicStatus(),
  });
});

return router;
}

export function applyRefundBalances(paymentId: number, bookingId: number, amountMinor: number) {
  const p = db.prepare('SELECT received_minor, refunded_minor FROM payments WHERE id = ?').get(paymentId) as { received_minor: number; refunded_minor: number };
  const nextPayRefunded = p.refunded_minor + amountMinor;
  const nextPayStatus = nextPayRefunded >= p.received_minor ? 'refunded' : 'partially_refunded';
  db.prepare('UPDATE payments SET refunded_minor = ?, status = ?, updated_at = ? WHERE id = ?').run(nextPayRefunded, nextPayStatus, new Date().toISOString(), paymentId);

  const b = db.prepare('SELECT amount_received_minor, refunded_minor, total_minor FROM bookings WHERE id = ?').get(bookingId) as { amount_received_minor: number; refunded_minor: number; total_minor: number };
  const nextBookRefunded = b.refunded_minor + amountMinor;
  const nextPayState = nextBookRefunded >= b.amount_received_minor && b.amount_received_minor > 0 ? 'refunded' : 'partially_refunded';
  db.prepare('UPDATE bookings SET refunded_minor = ?, payment_status = ?, updated_at = ? WHERE id = ?').run(nextBookRefunded, nextPayState, new Date().toISOString(), bookingId);
}

export default createRevenueRouter();
