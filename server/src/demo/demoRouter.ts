import { randomBytes } from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../database/db';
import { parseCookies } from '../middleware/auth';
import { createAdminRouter } from '../routes/admin';
import { createCrmRouter } from '../routes/crm';
import { createRevenueRouter } from '../routes/revenue';
import { logLeadActivity } from '../services/crmWorkflow';
import { demoStorage } from './demoContext';
import {
  createDemoSession,
  DEMO_COOKIE_NAME,
  destroyDemoSessionByToken,
  resetDemoSession,
  resolveDemoSession,
  startDemoCleanup,
} from './demoSessions';

const router = Router();
startDemoCleanup();

const demoUser = {
  id: 1,
  email: 'demo-admin@example.com',
  fullName: 'Aria Kapoor (Demo)',
  role: 'super_admin' as const,
  status: 'active',
};

const demoCreateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many demo sessions created recently. Please wait a moment.' },
});

function buildDemoCookie(token: string, maxAgeSeconds: number): string {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSiteEnv = (process.env.COOKIE_SAMESITE || 'lax').trim().toLowerCase();
  const sameSite = sameSiteEnv === 'none' && isProd ? 'None' : sameSiteEnv === 'strict' ? 'Strict' : 'Lax';
  const secure = isProd || sameSite === 'None' ? '; Secure' : '';
  return `${DEMO_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=${sameSite}; Path=/; Max-Age=${maxAgeSeconds}${secure}`;
}

function getDemoToken(req: Request): string | undefined {
  return parseCookies(req.get('cookie'))[DEMO_COOKIE_NAME];
}

function requireDemoSession(req: Request, res: Response, next: NextFunction) {
  const token = getDemoToken(req);
  const rec = resolveDemoSession(token);
  if (!rec) {
    return res.status(401).json({ error: 'Demo session expired or missing. Please launch the demo again.' });
  }
  res.locals.user = { ...demoUser };
  res.locals.sessionId = 1;
  return demoStorage.run({ sessionId: rec.sessionId, db: rec.db }, () => next());
}

const genRef = (prefix: string) => `${prefix}-DEMO-${randomBytes(3).toString('hex').toUpperCase()}`;

// ---- 1. DEMO SESSION LIFECYCLE ----
router.post('/session', demoCreateLimit, (_req, res) => {
  const { token, sessionId, expiresAt } = createDemoSession();
  res.setHeader('Set-Cookie', buildDemoCookie(token, 4 * 3600));
  return res.status(201).json({
    authenticated: true,
    demo: true,
    sessionId,
    expiresAt,
    user: demoUser,
    notice: 'Isolated demonstration session. Changes never affect live production data.',
  });
});

router.get('/auth/me', requireDemoSession, (_req, res) => {
  return res.json({ user: demoUser, demo: true, sessionId: demoStorage.getStore()?.sessionId });
});

router.post('/auth/logout', (req, res) => {
  destroyDemoSessionByToken(getDemoToken(req));
  res.setHeader('Set-Cookie', buildDemoCookie('', 0));
  return res.json({ loggedOut: true, demo: true });
});

router.post('/reset', (req, res) => {
  const out = resetDemoSession(getDemoToken(req));
  if (!out.ok) return res.status(401).json({ error: 'Demo session expired or missing.' });
  return res.json({ reset: true, sessionId: out.sessionId, message: 'Demo workspace restored to original synthetic records.' });
});

// ---- 2. ISOLATED DEMO WEBSITE PREVIEW (reads ONLY this client's session DB) ----
router.get('/preview', requireDemoSession, (_req, res) => {
  const homepage = db.prepare('SELECT * FROM demo_homepage_cms WHERE id = 1').get();
  const destinations = db.prepare("SELECT id, slug, name, country, region, domestic, image, tagline, best_time, duration, styles_json, status FROM destinations WHERE status = 'published' ORDER BY sort_order ASC, name ASC").all() as Record<string, unknown>[];
  const packages = db.prepare("SELECT id, slug, title, destination_id, country, region, duration_days, duration_nights, price_from_inr, category, hero_image, summary, featured FROM travel_packages WHERE status = 'published' ORDER BY featured DESC, sort_order ASC LIMIT 24").all();
  const journal = db.prepare("SELECT slug, title, category, image, reading_time, excerpt FROM journal_articles WHERE status = 'published' ORDER BY created_at DESC LIMIT 8").all();
  const experiences = db.prepare("SELECT * FROM demo_experiences WHERE status = 'published' ORDER BY title ASC").all();
  const accommodations = db.prepare("SELECT * FROM demo_accommodations WHERE status = 'published' ORDER BY name ASC").all();
  const seo = db.prepare('SELECT * FROM demo_seo_meta ORDER BY route ASC').all();
  return res.json({
    demo: true,
    sessionId: demoStorage.getStore()?.sessionId,
    homepage,
    destinations: destinations.map((d) => ({ ...d, domestic: Boolean(d.domestic), styles: JSON.parse(String(d.styles_json || '[]')) })),
    packages,
    journal,
    experiences,
    accommodations,
    seo,
  });
});

// ---- 3. DEMO BONUS ADMIN MODULES (Experiences, Accommodations, Homepage CMS, SEO) ----
const demoAdminExtras = Router();
demoAdminExtras.use(requireDemoSession);

demoAdminExtras.get('/experiences', (_req, res) => {
  return res.json({ items: db.prepare('SELECT * FROM demo_experiences ORDER BY updated_at DESC').all() });
});
demoAdminExtras.post('/experiences', (req, res) => {
  const p = z.object({
    title: z.string().trim().min(3).max(100),
    category: z.string().trim().min(2).max(50),
    destinationId: z.string().trim().min(1).max(60),
    duration: z.string().trim().min(2).max(40),
    priceFromINR: z.coerce.number().int().min(0).max(5_000_000),
    summary: z.string().trim().min(5).max(400),
    status: z.enum(['draft', 'published']).default('published'),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || 'Invalid experience.' });
  const id = `exp-${Date.now().toString(36)}`;
  db.prepare('INSERT INTO demo_experiences (id, title, category, destination_id, duration, price_from_inr, summary, image, status) VALUES (?, ?, ?, ?, ?, ?, ?, \'/images/experiences/cultural-walk.jpg\', ?)').run(
    id, p.data.title, p.data.category, p.data.destinationId, p.data.duration, p.data.priceFromINR, p.data.summary, p.data.status,
  );
  return res.status(201).json({ id, status: p.data.status });
});
demoAdminExtras.patch('/experiences/:id/status', (req, res) => {
  const p = z.object({ status: z.enum(['draft', 'published', 'archived']) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid status.' });
  db.prepare('UPDATE demo_experiences SET status = ?, updated_at = ? WHERE id = ?').run(p.data.status, new Date().toISOString(), req.params.id);
  return res.json({ updated: true });
});

demoAdminExtras.get('/accommodations', (_req, res) => {
  return res.json({ items: db.prepare('SELECT * FROM demo_accommodations ORDER BY updated_at DESC').all() });
});
demoAdminExtras.post('/accommodations', (req, res) => {
  const p = z.object({
    name: z.string().trim().min(3).max(120),
    destinationId: z.string().trim().min(1).max(60),
    tier: z.string().trim().min(2).max(60),
    roomStyle: z.string().trim().min(2).max(100),
    nightlyINR: z.coerce.number().int().min(1000).max(5_000_000),
    amenities: z.string().trim().max(300).default(''),
    status: z.enum(['draft', 'published']).default('published'),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || 'Invalid accommodation.' });
  const id = `acc-${Date.now().toString(36)}`;
  db.prepare('INSERT INTO demo_accommodations (id, name, destination_id, tier, room_style, nightly_inr, amenities, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, p.data.name, p.data.destinationId, p.data.tier, p.data.roomStyle, p.data.nightlyINR, p.data.amenities, p.data.status,
  );
  return res.status(201).json({ id, status: p.data.status });
});
demoAdminExtras.patch('/accommodations/:id/status', (req, res) => {
  const p = z.object({ status: z.enum(['draft', 'published', 'archived']) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid status.' });
  db.prepare('UPDATE demo_accommodations SET status = ?, updated_at = ? WHERE id = ?').run(p.data.status, new Date().toISOString(), req.params.id);
  return res.json({ updated: true });
});

demoAdminExtras.get('/homepage-cms', (_req, res) => {
  return res.json({ homepage: db.prepare('SELECT * FROM demo_homepage_cms WHERE id = 1').get() });
});
demoAdminExtras.patch('/homepage-cms', (req, res) => {
  const p = z.object({
    announcement: z.string().trim().max(200),
    heroEyebrow: z.string().trim().min(2).max(100),
    heroHeadline: z.string().trim().min(4).max(120),
    heroSubcopy: z.string().trim().min(4).max(300),
    featuredDestinationId: z.string().trim().min(1).max(60),
    showSeasonalStrip: z.boolean().default(true),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || 'Invalid homepage CMS data.' });
  db.prepare('UPDATE demo_homepage_cms SET announcement = ?, hero_eyebrow = ?, hero_headline = ?, hero_subcopy = ?, featured_destination_id = ?, show_seasonal_strip = ?, updated_at = ? WHERE id = 1').run(
    p.data.announcement, p.data.heroEyebrow, p.data.heroHeadline, p.data.heroSubcopy, p.data.featuredDestinationId, p.data.showSeasonalStrip ? 1 : 0, new Date().toISOString(),
  );
  return res.json({ updated: true });
});

demoAdminExtras.get('/seo-meta', (_req, res) => {
  return res.json({ items: db.prepare('SELECT * FROM demo_seo_meta ORDER BY route ASC').all() });
});
demoAdminExtras.patch('/seo-meta', (req, res) => {
  const p = z.object({
    route: z.string().trim().startsWith('/').max(120),
    metaTitle: z.string().trim().min(4).max(120),
    metaDescription: z.string().trim().min(10).max(260),
    robotsDirective: z.enum(['index, follow', 'noindex, nofollow']),
    canonicalNote: z.string().trim().max(120).default(''),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || 'Invalid SEO update.' });
  db.prepare('INSERT INTO demo_seo_meta (route, meta_title, meta_description, robots_directive, canonical_note, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(route) DO UPDATE SET meta_title=excluded.meta_title, meta_description=excluded.meta_description, robots_directive=excluded.robots_directive, canonical_note=excluded.canonical_note, updated_at=excluded.updated_at').run(
    p.data.route, p.data.metaTitle, p.data.metaDescription, p.data.robotsDirective, p.data.canonicalNote, new Date().toISOString(),
  );
  return res.json({ updated: true });
});

// ---- 4. DEMO SIMULATION HELPERS (Quotation Accept + Payment Success/Failure — ZERO real money!) ----
demoAdminExtras.post('/quotations/:id/simulate-accept', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const q = db.prepare('SELECT * FROM quotations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!q) return res.status(404).json({ error: 'Quotation not found.' });
  if (q.status === 'accepted') return res.status(409).json({ error: 'Demo quotation already accepted.' });
  const now = new Date().toISOString();
  const bookRef = genRef('BK');
  const dests = JSON.parse(String(q.destinations_json || '[]')) as string[];
  const bRes = db.prepare(
    `INSERT INTO bookings (reference_number, customer_id, enquiry_ref, quotation_id, quotation_ref, quotation_version, destination, travel_start_date, travel_end_date, adults, children, itinerary_snapshot_json, currency, total_minor, amount_received_minor, refunded_minor, outstanding_minor, payment_status, booking_status, supplier_confirmed, assigned_to_user_id, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 'unpaid', 'awaiting_payment', 0, ?, 'Simulated demo approval — no live booking.')`,
  ).run(bookRef, q.customer_id || null, q.enquiry_ref || null, q.id, q.reference_number, q.version, dests.join(', ') || 'Demo', q.travel_start_date, q.travel_end_date, q.adults, q.children, q.itinerary_json, q.currency, q.total_minor, q.total_minor, q.assigned_to_user_id || 1);
  const bookingId = Number(bRes.lastInsertRowid);
  db.prepare("UPDATE quotations SET status = 'accepted', accepted_at = ?, accepted_version = ?, accepted_name = 'Demo Client Approval', accepted_consent = 1, updated_at = ? WHERE id = ?").run(now, q.version, now, q.id);
  if (Number(q.deposit_minor) > 0 && Number(q.balance_minor) > 0) {
    db.prepare("INSERT INTO payment_schedules (booking_id, label, due_date, currency, expected_minor, paid_minor, status, sort_order) VALUES (?, 'Initial deposit', ?, ?, ?, 0, 'pending', 1)").run(bookingId, q.valid_until || '', q.currency, q.deposit_minor);
    db.prepare("INSERT INTO payment_schedules (booking_id, label, due_date, currency, expected_minor, paid_minor, status, sort_order) VALUES (?, 'Remaining balance', ?, ?, ?, 0, 'pending', 2)").run(bookingId, q.travel_start_date || '', q.currency, q.balance_minor);
  }
  if (q.enquiry_ref) logLeadActivity({ enquiryRef: String(q.enquiry_ref), customerId: q.customer_id ? Number(q.customer_id) : null, eventType: 'quotation_accepted', actorType: 'customer', summary: `[DEMO SIMULATION] Accepted quotation ${String(q.reference_number)}; created ${bookRef}.` });
  return res.status(201).json({ simulated: true, bookingId, bookingReference: bookRef });
});

demoAdminExtras.post('/bookings/:id/simulate-payment', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const parsed = z.object({ outcome: z.enum(['success', 'failure']).default('success'), amountMinor: z.number().int().positive().optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid simulation request.' });
  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!b) return res.status(404).json({ error: 'Booking not found.' });
  if (b.booking_status === 'cancelled') return res.status(409).json({ error: 'Booking is cancelled.' });
  const payAmount = Math.min(Number(b.outstanding_minor), parsed.data.amountMinor ?? Number(b.outstanding_minor));
  if (payAmount <= 0) return res.status(409).json({ error: 'Booking has no outstanding balance.' });

  const payRef = genRef('PAY');
  if (parsed.data.outcome === 'failure') {
    db.prepare("INSERT INTO payments (reference_number, booking_id, customer_id, provider, provider_order_id, currency, expected_minor, received_minor, status, method, is_verified, error_message, offline_note) VALUES (?, ?, ?, 'demo_simulated', ?, ?, ?, 0, 'failed', 'demo_card', 0, 'Simulated gateway decline (no real charge).', 'Demo failure simulation')").run(payRef, b.id, b.customer_id || null, `order_fail_${Date.now()}`, b.currency, payAmount);
    return res.json({ simulated: true, outcome: 'failure', referenceNumber: payRef, message: 'Simulated payment failure recorded (no real money involved).' });
  }

  const rcpt = genRef('RCPT');
  const nextRec = Number(b.amount_received_minor) + payAmount;
  const nextOut = Math.max(0, Number(b.total_minor) - nextRec);
  const nextPayStatus = nextOut === 0 ? 'paid' : 'partially_paid';
  const nextBookStatus = Number(b.supplier_confirmed) === 1 ? 'confirmed' : 'supplier_confirmation_pending';
  db.prepare("INSERT INTO payments (reference_number, booking_id, customer_id, provider, provider_order_id, provider_payment_id, currency, expected_minor, received_minor, status, method, is_verified, receipt_number, offline_note) VALUES (?, ?, ?, 'demo_simulated', ?, ?, ?, ?, ?, 'captured', 'demo_card', 0, ?, 'Simulated demo payment — no real money charged.')").run(payRef, b.id, b.customer_id || null, `order_demo_${Date.now()}`, `pay_demo_${Date.now()}`, b.currency, payAmount, payAmount, rcpt);
  db.prepare('UPDATE bookings SET amount_received_minor = ?, outstanding_minor = ?, payment_status = ?, booking_status = ?, updated_at = ? WHERE id = ?').run(nextRec, nextOut, nextPayStatus, nextBookStatus, new Date().toISOString(), b.id);
  return res.status(201).json({ simulated: true, outcome: 'success', referenceNumber: payRef, receiptNumber: rcpt, paymentStatus: nextPayStatus, bookingStatus: nextBookStatus, message: 'Simulated payment recorded — NOT a real financial transaction.' });
});

// Mount ALL real existing admin, CRM & revenue routers inside isolated demoStorage!
router.use('/admin', demoAdminExtras);
router.use('/admin', createRevenueRouter(requireDemoSession));
router.use('/admin', createCrmRouter(requireDemoSession));
router.use('/admin', createAdminRouter(requireDemoSession));

export default router;
