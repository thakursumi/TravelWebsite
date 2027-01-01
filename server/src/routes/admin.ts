import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { hashPassword } from '../auth/crypto';
import { hasPermission, ROLES, type StaffRole } from '../auth/rbac';
import { recordAudit } from '../database/audit';
import { LEAD_STATUSES, normalizeLeadStatus } from '../database/crmSchema';
import { db } from '../database/db';
import { requireAuth, requirePermission } from '../middleware/auth';
import { logLeadActivity } from '../services/crmWorkflow';

export function createAdminRouter(authMw: RequestHandler = requireAuth) {
const router = Router();
router.use(authMw);

// Safe idempotent migration for internal CRM notes on existing DBs
try {
  const cols = db.prepare('PRAGMA table_info(enquiries)').all() as { name: string }[];
  if (!cols.some((c) => c.name === 'internal_notes')) {
    db.exec("ALTER TABLE enquiries ADD COLUMN internal_notes TEXT NOT NULL DEFAULT ''");
  }
} catch {
  // Already exists or read-only
}

const ENQUIRY_STATUSES = LEAD_STATUSES;
const PUB_STATUSES = ['draft', 'published', 'archived'] as const;
const ALLOWED_MEDIA_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const safeImageUrl = z
  .string()
  .trim()
  .min(1)
  .max(300)
  .refine(
    (v) => (v.startsWith('/') && !v.startsWith('//') && !v.includes('..') && !v.includes('\\')) || /^https:\/\/[^\s]+$/i.test(v),
    'Image URL must be a relative path starting with / or an https:// URL.',
  );

const safeLimit = (raw: unknown, fallback = 25, max = 100) => {
  const n = Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, max) : fallback;
};
const safeOffset = (raw: unknown) => {
  const n = Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

// ---- EXECUTIVE OVERVIEW ----
router.get('/overview', (_req, res) => {
  const user = res.locals.user!;
  const count = (sql: string) => (db.prepare(sql).get() as { c: number }).c;

  const canEnq = hasPermission(user.role, 'enquiries:read');
  const canCust = hasPermission(user.role, 'customers:read');
  const canNl = hasPermission(user.role, 'newsletter:read');
  const canAudit = hasPermission(user.role, 'audit:read');

  const enquiriesByStatus = canEnq
    ? (db.prepare('SELECT status, COUNT(*) AS count FROM enquiries GROUP BY status ORDER BY count DESC').all() as { status: string; count: number }[])
    : [];
  const enquiriesByType = canEnq
    ? (db.prepare('SELECT type, COUNT(*) AS count FROM enquiries GROUP BY type ORDER BY count DESC').all() as { type: string; count: number }[])
    : [];
  const topDestinations = canEnq
    ? (db.prepare("SELECT COALESCE(NULLIF(destination, ''), 'Unspecified') AS label, COUNT(*) AS count FROM enquiries GROUP BY label ORDER BY count DESC LIMIT 6").all() as { label: string; count: number }[])
    : [];
  const recentAudit = canAudit
    ? db.prepare('SELECT id, actor_email, action, entity_type, entity_id, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 8').all()
    : [];

  return res.json({
    metrics: {
      destinationsTotal: count('SELECT COUNT(*) AS c FROM destinations'),
      destinationsPublished: count("SELECT COUNT(*) AS c FROM destinations WHERE status = 'published'"),
      packagesTotal: count('SELECT COUNT(*) AS c FROM travel_packages'),
      packagesPublished: count("SELECT COUNT(*) AS c FROM travel_packages WHERE status = 'published'"),
      journalTotal: count('SELECT COUNT(*) AS c FROM journal_articles'),
      enquiriesTotal: canEnq ? count('SELECT COUNT(*) AS c FROM enquiries') : null,
      enquiriesNew: canEnq ? count("SELECT COUNT(*) AS c FROM enquiries WHERE status = 'new'") : null,
      customersTotal: canCust ? count("SELECT COUNT(*) AS c FROM customers WHERE status = 'active'") : null,
      newsletterSubscribers: canNl ? count("SELECT COUNT(*) AS c FROM newsletter_subscriptions WHERE status = 'subscribed'") : null,
    },
    charts: {
      enquiriesByStatus,
      enquiriesByType,
      topDestinations,
    },
    recentAudit,
  });
});

// ---- ROLE-AWARE GLOBAL SEARCH ----
router.get('/search', (req, res) => {
  const user = res.locals.user!;
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q.length < 2) return res.json({ destinations: [], packages: [], enquiries: [], customers: [], journal: [] });
  const like = `%${q}%`;

  const destinations = hasPermission(user.role, 'destinations:read')
    ? db.prepare('SELECT id, slug, name, country, status FROM destinations WHERE lower(name) LIKE ? OR lower(country) LIKE ? LIMIT 5').all(like, like)
    : [];
  const packages = hasPermission(user.role, 'packages:read')
    ? db.prepare('SELECT id, slug, title, country, status FROM travel_packages WHERE lower(title) LIKE ? OR lower(country) LIKE ? LIMIT 5').all(like, like)
    : [];
  const enquiries = hasPermission(user.role, 'enquiries:read')
    ? db.prepare('SELECT reference_number, full_name, destination, status FROM enquiries WHERE lower(reference_number) LIKE ? OR lower(full_name) LIKE ? OR lower(destination) LIKE ? LIMIT 5').all(like, like, like)
    : [];
  const customers = hasPermission(user.role, 'customers:read')
    ? db.prepare('SELECT id, full_name, email, status FROM customers WHERE lower(full_name) LIKE ? OR lower(email) LIKE ? LIMIT 5').all(like, like)
    : [];
  const journal = hasPermission(user.role, 'journal:read')
    ? db.prepare('SELECT slug, title, category, status FROM journal_articles WHERE lower(title) LIKE ? OR lower(category) LIKE ? LIMIT 5').all(like, like)
    : [];

  return res.json({ destinations, packages, enquiries, customers, journal });
});

// ---- ENQUIRIES CRM & KANBAN ----
router.get('/enquiries', requirePermission('enquiries:read'), (req, res) => {
  const status = String(req.query.status || '').trim();
  const type = String(req.query.type || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const limit = safeLimit(req.query.limit, 50, 100);
  const offset = safeOffset(req.query.offset);

  const clauses: string[] = [];
  const params: unknown[] = [];
  if (status && (ENQUIRY_STATUSES as readonly string[]).includes(status)) {
    clauses.push('status = ?');
    params.push(status);
  }
  if (type && ['package', 'contact', 'callback', 'itinerary'].includes(type)) {
    clauses.push('type = ?');
    params.push(type);
  }
  if (q) {
    clauses.push('(lower(reference_number) LIKE ? OR lower(full_name) LIKE ? OR lower(email) LIKE ? OR lower(COALESCE(destination, \'\')) LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = (db.prepare(`SELECT COUNT(*) AS c FROM enquiries ${where}`).get(...params) as { c: number }).c;
  const rows = db
    .prepare(
      `SELECT reference_number, type, full_name, email, phone, destination, package_id, departure_city, travel_date, adults, children, budget_min, budget_max, travel_style, message, internal_notes, contact_preference, consent_given, status, created_at, updated_at
       FROM enquiries ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, limit, offset);
  return res.json({ total, limit, offset, items: rows });
});

router.get('/enquiries/:ref', requirePermission('enquiries:read'), (req, res) => {
  const row = db.prepare('SELECT * FROM enquiries WHERE reference_number = ?').get(req.params.ref) as Record<string, unknown> | undefined;
  if (!row) return res.status(404).json({ error: 'Enquiry not found.' });
  const itinerary = db.prepare('SELECT * FROM itinerary_requests WHERE enquiry_id = ?').get(row.id as number);
  const history = db.prepare("SELECT actor_email, action, metadata_json, created_at FROM audit_logs WHERE entity_type = 'enquiry' AND entity_id = ? ORDER BY created_at DESC LIMIT 20").all(req.params.ref);
  const { id: _internalId, ...safeEnquiry } = row;
  return res.json({ enquiry: safeEnquiry, itinerary: itinerary || null, history });
});

const patchEnquirySchema = z.object({
  status: z.string().trim().optional(),
  internalNotes: z.string().trim().max(3000).optional(),
});

router.patch('/enquiries/:ref', requirePermission('enquiries:write'), (req, res) => {
  const parsed = patchEnquirySchema.safeParse(req.body);
  if (!parsed.success || (parsed.data.status === undefined && parsed.data.internalNotes === undefined)) {
    return res.status(400).json({ error: 'Provide a valid status or internalNotes update.' });
  }
  const existing = db.prepare('SELECT status, internal_notes, customer_id, first_response_at FROM enquiries WHERE reference_number = ?').get(req.params.ref) as
    | { status: string; internal_notes: string; customer_id: number | null; first_response_at: string | null }
    | undefined;
  if (!existing) return res.status(404).json({ error: 'Enquiry not found.' });

  let nextStatus = existing.status;
  if (parsed.data.status !== undefined) {
    const norm = normalizeLeadStatus(parsed.data.status);
    if (!norm) return res.status(400).json({ error: `Invalid status. Allowed: ${ENQUIRY_STATUSES.join(', ')}` });
    nextStatus = norm;
  }
  const nextNotes = parsed.data.internalNotes ?? existing.internal_notes;
  const now = new Date().toISOString();
  const firstResp = !existing.first_response_at && nextStatus !== 'new' ? now : existing.first_response_at;
  db.prepare('UPDATE enquiries SET status = ?, internal_notes = ?, first_response_at = ?, updated_at = ? WHERE reference_number = ?').run(
    nextStatus,
    nextNotes,
    firstResp,
    now,
    req.params.ref,
  );
  const user = res.locals.user!;
  if (nextStatus !== existing.status) {
    logLeadActivity({ enquiryRef: req.params.ref, customerId: existing.customer_id, eventType: 'status_changed', actorType: 'staff', actorEmail: user.email, summary: `Status moved from ${existing.status} to ${nextStatus}.` });
  }
  recordAudit(
    { id: user.id, email: user.email },
    parsed.data.status ? 'enquiry.status_updated' : 'enquiry.notes_updated',
    'enquiry',
    req.params.ref,
    { status: nextStatus, notesUpdated: parsed.data.internalNotes !== undefined },
    res.locals.requestId,
  );
  return res.json({ updated: true, referenceNumber: req.params.ref, status: nextStatus, internalNotes: nextNotes });
});

// ---- CUSTOMERS ----
router.get('/customers', requirePermission('customers:read'), (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const limit = safeLimit(req.query.limit, 50, 100);
  const offset = safeOffset(req.query.offset);
  const rows = db
    .prepare(
      "SELECT id, full_name, email, phone, communication_preference, notes, enquiry_contact_opt_in, whatsapp_opt_in, whatsapp_opt_out_at, marketing_email_opt_in, marketing_whatsapp_opt_in, unsubscribed_email_at, email_suppressed_reason, status, created_at, updated_at FROM customers WHERE status != 'deleted' ORDER BY created_at DESC",
    )
    .all() as Record<string, unknown>[];
  const filtered = q
    ? rows.filter((c) => `${c.full_name} ${c.email} ${c.phone}`.toLowerCase().includes(q))
    : rows;
  return res.json({ total: filtered.length, limit, offset, items: filtered.slice(offset, offset + limit) });
});

const customerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(24),
  communicationPreference: z.enum(['Email', 'Phone', 'WhatsApp']).default('Email'),
  notes: z.string().trim().max(2000).default(''),
});

router.post('/customers', requirePermission('customers:write'), (req, res) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid customer data.', fields: parsed.error.flatten().fieldErrors });
  const result = db
    .prepare('INSERT INTO customers (full_name, email, phone, communication_preference, notes) VALUES (?, ?, ?, ?, ?)')
    .run(parsed.data.fullName, parsed.data.email, parsed.data.phone, parsed.data.communicationPreference, parsed.data.notes);
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'customer.created', 'customer', Number(result.lastInsertRowid), {}, res.locals.requestId);
  return res.status(201).json({ id: Number(result.lastInsertRowid) });
});

router.patch('/customers/:id', requirePermission('customers:write'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid customer id.' });
  const parsed = z
    .object({
      fullName: z.string().trim().min(2).max(100).optional(),
      phone: z.string().trim().min(7).max(24).optional(),
      communicationPreference: z.enum(['Email', 'Phone', 'WhatsApp']).optional(),
      notes: z.string().trim().max(2000).optional(),
      enquiryContactOptIn: z.boolean().optional(),
      whatsappOptIn: z.boolean().optional(),
      marketingEmailOptIn: z.boolean().optional(),
      marketingWhatsappOptIn: z.boolean().optional(),
      status: z.enum(['active', 'archived']).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid update payload.' });
  const cur = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Customer not found.' });
  const now = new Date().toISOString();
  const nextWaOptIn = parsed.data.whatsappOptIn !== undefined ? (parsed.data.whatsappOptIn ? 1 : 0) : cur.whatsapp_opt_in;
  const nextWaOptOut = parsed.data.whatsappOptIn === false ? now : parsed.data.whatsappOptIn === true ? null : cur.whatsapp_opt_out_at;
  const nextMktEmail = parsed.data.marketingEmailOptIn !== undefined ? (parsed.data.marketingEmailOptIn ? 1 : 0) : cur.marketing_email_opt_in;
  const nextUnsubEmail = parsed.data.marketingEmailOptIn === false ? now : parsed.data.marketingEmailOptIn === true ? null : cur.unsubscribed_email_at;
  db.prepare(
    'UPDATE customers SET full_name = ?, phone = ?, communication_preference = ?, notes = ?, enquiry_contact_opt_in = ?, whatsapp_opt_in = ?, whatsapp_opt_out_at = ?, marketing_email_opt_in = ?, marketing_whatsapp_opt_in = ?, unsubscribed_email_at = ?, status = ?, updated_at = ? WHERE id = ?',
  ).run(
    parsed.data.fullName ?? cur.full_name,
    parsed.data.phone ?? cur.phone,
    parsed.data.communicationPreference ?? cur.communication_preference,
    parsed.data.notes ?? cur.notes,
    parsed.data.enquiryContactOptIn !== undefined ? (parsed.data.enquiryContactOptIn ? 1 : 0) : cur.enquiry_contact_opt_in,
    nextWaOptIn,
    nextWaOptOut,
    nextMktEmail,
    parsed.data.marketingWhatsappOptIn !== undefined ? (parsed.data.marketingWhatsappOptIn ? 1 : 0) : cur.marketing_whatsapp_opt_in,
    nextUnsubEmail,
    parsed.data.status ?? cur.status,
    now,
    id,
  );
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'customer.updated', 'customer', id, { status: parsed.data.status ?? cur.status }, res.locals.requestId);
  return res.json({ updated: true, id });
});

// ---- DESTINATIONS CRUD ----
const destWriteSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]+$/).max(60),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(60),
  name: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  region: z.string().trim().min(2).max(80),
  domestic: z.boolean().default(false),
  image: safeImageUrl,
  tagline: z.string().trim().min(4).max(180),
  intro: z.string().trim().min(10).max(1200),
  bestTime: z.string().trim().min(3).max(120),
  duration: z.string().trim().min(3).max(60),
  experiences: z.array(z.string().trim().min(2).max(100)).min(1).max(12),
  tip: z.string().trim().max(500).default(''),
  styles: z.array(z.string().trim().min(2).max(40)).min(1).max(8),
  coordinates: z.string().trim().max(80).default(''),
  status: z.enum(PUB_STATUSES).default('draft'),
});

router.get('/destinations', requirePermission('destinations:read'), (req, res) => {
  const status = String(req.query.status || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const rows = db.prepare('SELECT id, slug, name, country, region, domestic, image, tagline, intro, best_time, duration, experiences_json, tip, styles_json, coordinates, status, updated_at FROM destinations ORDER BY sort_order ASC, name ASC').all() as Record<string, unknown>[];
  const filtered = rows
    .filter((r) => (!status || r.status === status))
    .filter((r) => (!q || `${r.name} ${r.country} ${r.region}`.toLowerCase().includes(q)))
    .map((r) => ({
      id: r.id, slug: r.slug, name: r.name, country: r.country, region: r.region,
      domestic: Boolean(r.domestic), image: r.image, tagline: r.tagline, intro: r.intro,
      bestTime: r.best_time, duration: r.duration,
      experiences: JSON.parse(String(r.experiences_json || '[]')),
      tip: r.tip, styles: JSON.parse(String(r.styles_json || '[]')),
      coordinates: r.coordinates, status: r.status, updatedAt: r.updated_at,
    }));
  return res.json({ items: filtered });
});

router.post('/destinations', requirePermission('destinations:write'), (req, res) => {
  const parsed = destWriteSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid destination payload.', fields: parsed.error.flatten().fieldErrors });
  const d = parsed.data;
  try {
    db.prepare(
      `INSERT INTO destinations (id, slug, name, country, region, domestic, image, tagline, intro, best_time, duration, experiences_json, tip, styles_json, coordinates, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(d.id, d.slug, d.name, d.country, d.region, d.domestic ? 1 : 0, d.image, d.tagline, d.intro, d.bestTime, d.duration, JSON.stringify(d.experiences), d.tip, JSON.stringify(d.styles), d.coordinates, d.status);
  } catch (e) {
    if (e instanceof Error && e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Destination ID or slug already exists.' });
    throw e;
  }
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'destination.created', 'destination', d.id, { status: d.status }, res.locals.requestId);
  return res.status(201).json({ id: d.id, slug: d.slug, status: d.status });
});

router.patch('/destinations/:id', requirePermission('destinations:write'), (req, res) => {
  const cur = db.prepare('SELECT * FROM destinations WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Destination not found.' });
  const parsed = destWriteSchema.partial().omit({ id: true }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid destination update.' });
  const d = parsed.data;
  db.prepare(
    `UPDATE destinations SET slug = ?, name = ?, country = ?, region = ?, domestic = ?, image = ?, tagline = ?, intro = ?, best_time = ?, duration = ?, experiences_json = ?, tip = ?, styles_json = ?, coordinates = ?, status = ?, updated_at = ? WHERE id = ?`,
  ).run(
    d.slug ?? cur.slug, d.name ?? cur.name, d.country ?? cur.country, d.region ?? cur.region,
    d.domestic !== undefined ? (d.domestic ? 1 : 0) : cur.domestic,
    d.image ?? cur.image, d.tagline ?? cur.tagline, d.intro ?? cur.intro,
    d.bestTime ?? cur.best_time, d.duration ?? cur.duration,
    d.experiences ? JSON.stringify(d.experiences) : cur.experiences_json,
    d.tip ?? cur.tip,
    d.styles ? JSON.stringify(d.styles) : cur.styles_json,
    d.coordinates ?? cur.coordinates,
    d.status ?? cur.status,
    new Date().toISOString(),
    req.params.id,
  );
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'destination.updated', 'destination', req.params.id, { status: d.status ?? cur.status }, res.locals.requestId);
  return res.json({ updated: true, id: req.params.id });
});

router.patch('/destinations/:id/status', requirePermission('destinations:write'), (req, res) => {
  const parsed = z.object({ status: z.enum(PUB_STATUSES) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status.' });
  const r = db.prepare('UPDATE destinations SET status = ?, updated_at = ? WHERE id = ?').run(parsed.data.status, new Date().toISOString(), req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'Destination not found.' });
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'destination.status_updated', 'destination', req.params.id, { status: parsed.data.status }, res.locals.requestId);
  return res.json({ updated: true, id: req.params.id, status: parsed.data.status });
});

router.delete('/destinations/:id', requirePermission('destinations:write'), (req, res) => {
  const linked = (db.prepare("SELECT COUNT(*) AS c FROM travel_packages WHERE destination_id = ? AND status != 'archived'").get(req.params.id) as { c: number }).c;
  if (linked > 0) return res.status(409).json({ error: 'Cannot archive destination while active packages reference it.' });
  const r = db.prepare("UPDATE destinations SET status = 'archived', updated_at = ? WHERE id = ?").run(new Date().toISOString(), req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'Destination not found.' });
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'destination.archived', 'destination', req.params.id, {}, res.locals.requestId);
  return res.json({ archived: true, id: req.params.id });
});

// ---- PACKAGES CRUD & ITINERARY BUILDER ----
const itineraryDaySchema = z.object({
  day: z.number().int().min(1).max(30),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(800),
});

const pkgWriteSchema = z
  .object({
    id: z.string().trim().regex(/^[a-z0-9-]+$/).max(80),
    slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(80),
    title: z.string().trim().min(3).max(120),
    destinationId: z.string().trim().min(1).max(60),
    durationDays: z.number().int().min(1).max(30),
    durationNights: z.number().int().min(0).max(29),
    priceFromINR: z.number().int().positive().max(50000000),
    category: z.string().trim().min(2).max(40),
    travelStyles: z.array(z.string().trim().min(2).max(40)).min(1).max(8),
    heroImage: safeImageUrl,
    gallery: z.array(safeImageUrl).min(1).max(12),
    highlights: z.array(z.string().trim().min(2).max(120)).min(1).max(10),
    inclusions: z.array(z.string().trim().min(2).max(160)).min(1).max(20),
    exclusions: z.array(z.string().trim().min(2).max(160)).max(20).default([]),
    dayWiseItinerary: z.array(itineraryDaySchema),
    hotelCategory: z.string().trim().min(2).max(120),
    transferIncluded: z.boolean().default(true),
    mealsIncluded: z.string().trim().max(120).default('Daily breakfast'),
    flightIncluded: z.boolean().default(false),
    visaInformation: z.string().trim().max(600).default(''),
    summary: z.string().trim().min(10).max(600),
    featured: z.boolean().default(false),
    status: z.enum(PUB_STATUSES).default('draft'),
  })
  .refine((p) => p.dayWiseItinerary.length === p.durationDays, {
    message: 'Itinerary day count must match durationDays.',
    path: ['dayWiseItinerary'],
  });

router.get('/packages', requirePermission('packages:read'), (req, res) => {
  const status = String(req.query.status || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const rows = db.prepare('SELECT * FROM travel_packages ORDER BY sort_order ASC, title ASC').all() as Record<string, unknown>[];
  const items = rows
    .filter((r) => (!status || r.status === status))
    .filter((r) => (!q || `${r.title} ${r.country} ${r.category}`.toLowerCase().includes(q)))
    .map((r) => ({
      id: r.id, slug: r.slug, title: r.title, destinationId: r.destination_id,
      country: r.country, region: r.region, type: r.type,
      durationDays: r.duration_days, durationNights: r.duration_nights,
      priceFromINR: r.price_from_inr, currency: r.currency, category: r.category,
      travelStyles: JSON.parse(String(r.travel_styles_json || '[]')),
      heroImage: r.hero_image, gallery: JSON.parse(String(r.gallery_json || '[]')),
      highlights: JSON.parse(String(r.highlights_json || '[]')),
      inclusions: JSON.parse(String(r.inclusions_json || '[]')),
      exclusions: JSON.parse(String(r.exclusions_json || '[]')),
      dayWiseItinerary: JSON.parse(String(r.itinerary_json || '[]')),
      hotelCategory: r.hotel_category, transferIncluded: Boolean(r.transfer_included),
      mealsIncluded: r.meals_included, flightIncluded: Boolean(r.flight_included),
      visaInformation: r.visa_information, featured: Boolean(r.featured),
      summary: r.summary, status: r.status, updatedAt: r.updated_at,
    }));
  return res.json({ items });
});

router.post('/packages', requirePermission('packages:write'), (req, res) => {
  const parsed = pkgWriteSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid package.', fields: parsed.error.flatten().fieldErrors });
  const p = parsed.data;
  const dest = db.prepare('SELECT country, region, domestic FROM destinations WHERE id = ?').get(p.destinationId) as { country: string; region: string; domestic: number } | undefined;
  if (!dest) return res.status(400).json({ error: 'Referenced destinationId does not exist.' });
  try {
    db.prepare(
      `INSERT INTO travel_packages
       (id, slug, title, destination_id, country, region, type, duration_days, duration_nights, price_from_inr, currency, category, travel_styles_json, hero_image, gallery_json, highlights_json, inclusions_json, exclusions_json, itinerary_json, route_json, hotel_category, transfer_included, meals_included, flight_included, visa_information, faq_json, featured, sample_pricing, summary, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, '[]', ?, 1, ?, ?)`,
    ).run(
      p.id, p.slug, p.title, p.destinationId, dest.country, dest.region, dest.domestic ? 'Domestic' : 'International',
      p.durationDays, p.durationNights, p.priceFromINR, p.category, JSON.stringify(p.travelStyles),
      p.heroImage, JSON.stringify(p.gallery), JSON.stringify(p.highlights), JSON.stringify(p.inclusions),
      JSON.stringify(p.exclusions), JSON.stringify(p.dayWiseItinerary), p.hotelCategory,
      p.transferIncluded ? 1 : 0, p.mealsIncluded, p.flightIncluded ? 1 : 0, p.visaInformation,
      p.featured ? 1 : 0, p.summary, p.status,
    );
  } catch (e) {
    if (e instanceof Error && e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Package ID or slug already exists.' });
    throw e;
  }
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'package.created', 'package', p.id, { status: p.status }, res.locals.requestId);
  return res.status(201).json({ id: p.id, slug: p.slug, status: p.status });
});

router.patch('/packages/:id', requirePermission('packages:write'), (req, res) => {
  const cur = db.prepare('SELECT * FROM travel_packages WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Package not found.' });
  const parsed = z
    .object({
      title: z.string().trim().min(3).max(120).optional(),
      priceFromINR: z.number().int().positive().max(50000000).optional(),
      durationDays: z.number().int().min(1).max(30).optional(),
      durationNights: z.number().int().min(0).max(29).optional(),
      summary: z.string().trim().min(10).max(600).optional(),
      hotelCategory: z.string().trim().min(2).max(120).optional(),
      mealsIncluded: z.string().trim().max(120).optional(),
      transferIncluded: z.boolean().optional(),
      flightIncluded: z.boolean().optional(),
      featured: z.boolean().optional(),
      highlights: z.array(z.string().trim().min(2).max(120)).min(1).max(10).optional(),
      inclusions: z.array(z.string().trim().min(2).max(160)).min(1).max(20).optional(),
      exclusions: z.array(z.string().trim().min(2).max(160)).max(20).optional(),
      dayWiseItinerary: z.array(itineraryDaySchema).min(1).max(30).optional(),
      status: z.enum(PUB_STATUSES).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid package update.' });
  const p = parsed.data;
  const nextItinerary = p.dayWiseItinerary ?? (JSON.parse(String(cur.itinerary_json || '[]')) as { day: number }[]);
  const nextDays = p.durationDays ?? Number(cur.duration_days);
  if (nextItinerary.length !== nextDays) {
    return res.status(400).json({ error: `Itinerary has ${nextItinerary.length} days but durationDays is ${nextDays}. Keep them synchronized.` });
  }
  const normalizedItin = nextItinerary.map((d, i) => ({ ...d, day: i + 1 }));
  db.prepare(
    `UPDATE travel_packages SET title = ?, price_from_inr = ?, duration_days = ?, duration_nights = ?, summary = ?, hotel_category = ?, meals_included = ?, transfer_included = ?, flight_included = ?, featured = ?, highlights_json = ?, inclusions_json = ?, exclusions_json = ?, itinerary_json = ?, status = ?, updated_at = ? WHERE id = ?`,
  ).run(
    p.title ?? cur.title, p.priceFromINR ?? cur.price_from_inr, nextDays, p.durationNights ?? Math.max(0, nextDays - 1),
    p.summary ?? cur.summary, p.hotelCategory ?? cur.hotel_category, p.mealsIncluded ?? cur.meals_included,
    p.transferIncluded !== undefined ? (p.transferIncluded ? 1 : 0) : cur.transfer_included,
    p.flightIncluded !== undefined ? (p.flightIncluded ? 1 : 0) : cur.flight_included,
    p.featured !== undefined ? (p.featured ? 1 : 0) : cur.featured,
    p.highlights ? JSON.stringify(p.highlights) : cur.highlights_json,
    p.inclusions ? JSON.stringify(p.inclusions) : cur.inclusions_json,
    p.exclusions ? JSON.stringify(p.exclusions) : cur.exclusions_json,
    JSON.stringify(normalizedItin),
    p.status ?? cur.status,
    new Date().toISOString(),
    req.params.id,
  );
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'package.updated', 'package', req.params.id, { days: nextDays, status: p.status ?? cur.status }, res.locals.requestId);
  return res.json({ updated: true, id: req.params.id, durationDays: nextDays });
});

router.post('/packages/:id/duplicate', requirePermission('packages:write'), (req, res) => {
  const cur = db.prepare('SELECT * FROM travel_packages WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Package not found.' });
  const suffix = Date.now().toString(36).slice(-4);
  const newId = `${cur.id}-copy-${suffix}`;
  db.prepare(
    `INSERT INTO travel_packages
     (id, slug, title, destination_id, country, region, type, duration_days, duration_nights, price_from_inr, currency, category, travel_styles_json, hero_image, gallery_json, highlights_json, inclusions_json, exclusions_json, itinerary_json, route_json, hotel_category, transfer_included, meals_included, flight_included, visa_information, faq_json, featured, sample_pricing, summary, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'draft')`,
  ).run(
    newId, newId, `${cur.title} (Draft Copy)`, cur.destination_id, cur.country, cur.region, cur.type,
    cur.duration_days, cur.duration_nights, cur.price_from_inr, cur.currency, cur.category,
    cur.travel_styles_json, cur.hero_image, cur.gallery_json, cur.highlights_json,
    cur.inclusions_json, cur.exclusions_json, cur.itinerary_json, cur.route_json,
    cur.hotel_category, cur.transfer_included, cur.meals_included, cur.flight_included,
    cur.visa_information, cur.faq_json, cur.sample_pricing, cur.summary,
  );
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'package.duplicated', 'package', newId, { source: req.params.id }, res.locals.requestId);
  return res.status(201).json({ id: newId, slug: newId, status: 'draft' });
});

router.patch('/packages/:id/status', requirePermission('packages:write'), (req, res) => {
  const parsed = z.object({ status: z.enum(PUB_STATUSES) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status.' });
  const r = db.prepare('UPDATE travel_packages SET status = ?, updated_at = ? WHERE id = ?').run(parsed.data.status, new Date().toISOString(), req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'Package not found.' });
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'package.status_updated', 'package', req.params.id, { status: parsed.data.status }, res.locals.requestId);
  return res.json({ updated: true, id: req.params.id, status: parsed.data.status });
});

router.delete('/packages/:id', requirePermission('packages:write'), (req, res) => {
  const r = db.prepare("UPDATE travel_packages SET status = 'archived', updated_at = ? WHERE id = ?").run(new Date().toISOString(), req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'Package not found.' });
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'package.archived', 'package', req.params.id, {}, res.locals.requestId);
  return res.json({ archived: true, id: req.params.id });
});

// ---- JOURNAL CMS ----
router.get('/journal', requirePermission('journal:read'), (_req, res) => {
  const rows = db.prepare('SELECT slug, title, category, image, reading_time, excerpt, status, updated_at FROM journal_articles ORDER BY created_at DESC').all();
  return res.json({ items: rows });
});

const articleSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(100),
  title: z.string().trim().min(4).max(140),
  category: z.string().trim().min(2).max(60),
  image: safeImageUrl,
  readingTime: z.number().int().min(1).max(60),
  excerpt: z.string().trim().min(10).max(400),
  paragraphs: z.array(z.string().trim().min(5).max(3000)).min(1).max(20),
  tips: z.array(z.string().trim().min(3).max(300)).max(10).default([]),
  status: z.enum(PUB_STATUSES).default('draft'),
});

router.post('/journal', requirePermission('journal:write'), (req, res) => {
  const parsed = articleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article.' });
  const a = parsed.data;
  try {
    db.prepare(
      'INSERT INTO journal_articles (slug, title, category, image, reading_time, excerpt, body_json, tips_json, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(a.slug, a.title, a.category, a.image, a.readingTime, a.excerpt, JSON.stringify([{ paragraphs: a.paragraphs }]), JSON.stringify(a.tips), a.status);
  } catch (e) {
    if (e instanceof Error && e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Article slug already exists.' });
    throw e;
  }
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'journal.created', 'journal_article', a.slug, { status: a.status }, res.locals.requestId);
  return res.status(201).json({ slug: a.slug, status: a.status });
});

router.patch('/journal/:slug/status', requirePermission('journal:write'), (req, res) => {
  const parsed = z.object({ status: z.enum(PUB_STATUSES) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status.' });
  const r = db.prepare('UPDATE journal_articles SET status = ?, updated_at = ? WHERE slug = ?').run(parsed.data.status, new Date().toISOString(), req.params.slug);
  if (!r.changes) return res.status(404).json({ error: 'Article not found.' });
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'journal.status_updated', 'journal_article', req.params.slug, { status: parsed.data.status }, res.locals.requestId);
  return res.json({ updated: true, slug: req.params.slug, status: parsed.data.status });
});

// ---- NEWSLETTER, MEDIA, SETTINGS ----
router.get('/newsletter', requirePermission('newsletter:read'), (_req, res) => {
  const rows = db.prepare('SELECT id, email, status, consent_given, consent_at, updated_at FROM newsletter_subscriptions ORDER BY created_at DESC LIMIT 100').all();
  return res.json({ items: rows });
});

router.get('/media', requirePermission('media:read'), (_req, res) => {
  const rows = db.prepare("SELECT id, storage_key, filename, mime_type, byte_size, alt_text, is_conceptual, status, created_at FROM media_assets WHERE status = 'active' ORDER BY created_at DESC").all();
  return res.json({ items: rows });
});

const mediaMetaSchema = z.object({
  storageKey: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine(
      (k) => /^\/images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp|avif)$/i.test(k) && !k.includes('..'),
      'Storage key must be a safe image path within /images/ (.jpg, .jpeg, .png, .webp, .avif).',
    ),
  filename: z.string().trim().regex(/^[a-zA-Z0-9._-]+$/).max(120),
  mimeType: z.string().trim().refine((m) => ALLOWED_MEDIA_MIMES.has(m), 'Unsupported image MIME type.'),
  byteSize: z.number().int().min(1).max(5 * 1024 * 1024),
  altText: z.string().trim().min(2).max(240),
  isConceptual: z.boolean().default(false),
});

router.post('/media', requirePermission('media:write'), (req, res) => {
  const parsed = mediaMetaSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid media metadata.' });
  const m = parsed.data;
  const user = res.locals.user!;
  try {
    const r = db
      .prepare('INSERT INTO media_assets (storage_key, filename, mime_type, byte_size, alt_text, is_conceptual, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(m.storageKey, m.filename, m.mimeType, m.byteSize, m.altText, m.isConceptual ? 1 : 0, user.id);
    recordAudit({ id: user.id, email: user.email }, 'media.registered', 'media_asset', Number(r.lastInsertRowid), { mimeType: m.mimeType }, res.locals.requestId);
    return res.status(201).json({ id: Number(r.lastInsertRowid), storageKey: m.storageKey });
  } catch (e) {
    if (e instanceof Error && e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Media key already exists.' });
    throw e;
  }
});

router.get('/settings', requirePermission('settings:read'), (_req, res) => {
  const rows = db.prepare('SELECT key, value_json, updated_at FROM business_settings').all() as { key: string; value_json: string; updated_at: string }[];
  return res.json({ items: rows.map((r) => ({ key: r.key, value: JSON.parse(r.value_json), updatedAt: r.updated_at })) });
});

router.patch('/settings/:key', requirePermission('settings:write'), (req, res) => {
  const allowedKeys = new Set(['brand_name', 'sample_mode', 'default_currency', 'verified_social_links', 'contact_info']);
  if (!allowedKeys.has(req.params.key)) return res.status(400).json({ error: 'Unknown setting key.' });
  const rawValue = req.body?.value ?? null;
  const serialized = JSON.stringify(rawValue);
  if (serialized.length > 10_000) return res.status(400).json({ error: 'Setting payload exceeds 10 KB limit.' });
  if (req.params.key === 'verified_social_links' && rawValue && typeof rawValue === 'object') {
    for (const url of Object.values(rawValue as Record<string, unknown>)) {
      if (url !== null && url !== '' && (typeof url !== 'string' || !/^https:\/\/[^\s]+$/i.test(url))) {
        return res.status(400).json({ error: 'Social links must be valid https:// URLs.' });
      }
    }
  }
  db.prepare('INSERT INTO business_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at').run(
    req.params.key,
    serialized,
    new Date().toISOString(),
  );
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'settings.updated', 'business_setting', req.params.key, {}, res.locals.requestId);
  return res.json({ updated: true, key: req.params.key });
});

// ---- STAFF & RBAC ----
router.get('/staff', requirePermission('staff:manage'), (_req, res) => {
  const rows = db.prepare('SELECT id, email, full_name, role, status, created_at FROM staff_users ORDER BY id ASC').all();
  return res.json({ items: rows });
});

const createStaffSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  fullName: z.string().trim().min(2).max(100),
  password: z.string().min(12, 'Password must be at least 12 characters.').max(200),
  role: z.enum(ROLES),
});

router.post('/staff', requirePermission('staff:manage'), (req, res) => {
  const parsed = createStaffSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid staff payload.' });
  const s = parsed.data;
  try {
    const r = db
      .prepare('INSERT INTO staff_users (email, full_name, password_hash, role, status) VALUES (?, ?, ?, ?, ?)')
      .run(s.email, s.fullName, hashPassword(s.password), s.role, 'active');
    const user = res.locals.user!;
    recordAudit({ id: user.id, email: user.email }, 'staff.created', 'staff_user', Number(r.lastInsertRowid), { role: s.role }, res.locals.requestId);
    return res.status(201).json({ id: Number(r.lastInsertRowid), email: s.email, role: s.role });
  } catch (e) {
    if (e instanceof Error && e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Staff email already exists.' });
    throw e;
  }
});

router.patch('/staff/:id', requirePermission('staff:manage'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid staff id.' });
  const parsed = z.object({ role: z.enum(ROLES).optional(), status: z.enum(['active', 'disabled']).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid staff update.' });
  const target = db.prepare('SELECT id, role, status FROM staff_users WHERE id = ?').get(id) as
    | { id: number; role: StaffRole; status: string }
    | undefined;
  if (!target) return res.status(404).json({ error: 'Staff user not found.' });

  const nextRole = parsed.data.role ?? target.role;
  const nextStatus = parsed.data.status ?? target.status;

  // Prevent disabling or demoting the final active super_admin
  if (target.role === 'super_admin' && (nextRole !== 'super_admin' || nextStatus !== 'active')) {
    const activeSupers = (db.prepare("SELECT COUNT(*) AS c FROM staff_users WHERE role = 'super_admin' AND status = 'active'").get() as { c: number }).c;
    if (activeSupers <= 1) {
      return res.status(409).json({ error: 'Cannot disable or demote the final active super_admin account.' });
    }
  }

  db.prepare('UPDATE staff_users SET role = ?, status = ?, updated_at = ? WHERE id = ?').run(nextRole, nextStatus, new Date().toISOString(), id);
  if (nextStatus === 'disabled') {
    db.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(new Date().toISOString(), id);
  }
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'staff.updated', 'staff_user', id, { role: nextRole, status: nextStatus }, res.locals.requestId);
  return res.json({ updated: true, id, role: nextRole, status: nextStatus });
});

router.get('/audit-logs', requirePermission('audit:read'), (req, res) => {
  const limit = safeLimit(req.query.limit, 50, 100);
  const offset = safeOffset(req.query.offset);
  const total = (db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get() as { c: number }).c;
  const rows = db.prepare('SELECT id, actor_email, action, entity_type, entity_id, metadata_json, request_id, created_at FROM audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset);
  return res.json({ total, limit, offset, items: rows });
});

return router;
}

export default createAdminRouter();
