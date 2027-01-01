import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { createOpaqueToken, sha256 } from '../auth/crypto';
import { db } from '../database/db';
import { isRecommendedMonth } from '../../../src/data/travel';

const router = Router();

// Short-lived public edge/browser cache strictly for published read-only catalog endpoints
const publicCache = (_req: unknown, res: { setHeader: (k: string, v: string) => void }, next: () => void) => {
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  next();
};

const newsletterLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many subscription attempts. Please try again shortly.' },
});

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapDestination(row: Record<string, unknown>) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    country: row.country,
    region: row.region,
    domestic: Boolean(row.domestic),
    image: row.image,
    tagline: row.tagline,
    intro: row.intro,
    bestTime: row.best_time,
    duration: row.duration,
    experiences: parseJson<string[]>(row.experiences_json as string, []),
    tip: row.tip,
    styles: parseJson<string[]>(row.styles_json as string, []),
    coordinates: row.coordinates,
    practicalInfo: parseJson(row.practical_json as string, null),
  };
}

function mapPackage(row: Record<string, unknown>) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    destinationId: row.destination_id,
    country: row.country,
    region: row.region,
    type: row.type,
    durationDays: row.duration_days,
    durationNights: row.duration_nights,
    priceFromINR: row.price_from_inr,
    currency: row.currency,
    category: row.category,
    travelStyles: parseJson<string[]>(row.travel_styles_json as string, []),
    heroImage: row.hero_image,
    gallery: parseJson<string[]>(row.gallery_json as string, []),
    highlights: parseJson<string[]>(row.highlights_json as string, []),
    inclusions: parseJson<string[]>(row.inclusions_json as string, []),
    exclusions: parseJson<string[]>(row.exclusions_json as string, []),
    dayWiseItinerary: parseJson(row.itinerary_json as string, []),
    routeStops: parseJson(row.route_json as string, []),
    hotelCategory: row.hotel_category,
    transferIncluded: Boolean(row.transfer_included),
    mealsIncluded: row.meals_included,
    flightIncluded: Boolean(row.flight_included),
    visaInformation: row.visa_information,
    faq: parseJson(row.faq_json as string, []),
    featured: Boolean(row.featured),
    samplePricing: Boolean(row.sample_pricing),
    summary: row.summary,
  };
}

const parseLimit = (raw: unknown, fallback = 50, max = 100) => {
  const n = Number.parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, max);
};

const parseOffset = (raw: unknown) => {
  const n = Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

router.get('/destinations', publicCache, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const type = String(req.query.type || '').trim().toLowerCase();
  const region = String(req.query.region || '').trim().toLowerCase();
  const style = String(req.query.style || '').trim().toLowerCase();
  const month = String(req.query.month || '').trim();
  const limit = parseLimit(req.query.limit, 50, 100);
  const offset = parseOffset(req.query.offset);

  const rows = db.prepare("SELECT * FROM destinations WHERE status = 'published' ORDER BY sort_order ASC, name ASC").all() as Record<string, unknown>[];
  let items = rows.map(mapDestination);

  if (q) {
    items = items.filter((d) => `${d.name} ${d.country} ${d.region} ${d.tagline}`.toLowerCase().includes(q));
  }
  if (type === 'india' || type === 'domestic') items = items.filter((d) => d.domestic);
  if (type === 'international') items = items.filter((d) => !d.domestic);
  if (region) items = items.filter((d) => String(d.region).toLowerCase() === region);
  if (style) items = items.filter((d) => d.styles.some((s) => s.toLowerCase() === style));
  if (month) items = items.filter((d) => isRecommendedMonth(String(d.bestTime), month));

  return res.json({
    total: items.length,
    limit,
    offset,
    items: items.slice(offset, offset + limit),
  });
});

router.get('/destinations/:slug', publicCache, (req, res) => {
  const row = db
    .prepare("SELECT * FROM destinations WHERE slug = ? AND status = 'published'")
    .get(req.params.slug) as Record<string, unknown> | undefined;
  if (!row) return res.status(404).json({ error: 'Destination not found.' });
  const relatedPackages = (
    db
      .prepare("SELECT * FROM travel_packages WHERE destination_id = ? AND status = 'published' ORDER BY featured DESC, sort_order ASC")
      .all(row.id as string) as Record<string, unknown>[]
  ).map(mapPackage);
  return res.json({ destination: mapDestination(row), packages: relatedPackages });
});

router.get('/packages', publicCache, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const destination = String(req.query.destination || '').trim().toLowerCase();
  const region = String(req.query.region || '').trim().toLowerCase();
  const type = String(req.query.type || '').trim().toLowerCase();
  const style = String(req.query.style || '').trim().toLowerCase();
  const budget = String(req.query.budget || '').trim().toLowerCase();
  const minPriceRaw = Number.parseInt(String(req.query.minPrice ?? ''), 10);
  const maxPriceRaw = Number.parseInt(String(req.query.maxPrice ?? ''), 10);
  const minPrice = Number.isFinite(minPriceRaw) && minPriceRaw >= 0 ? minPriceRaw : null;
  const maxPrice = Number.isFinite(maxPriceRaw) && maxPriceRaw >= 0 ? maxPriceRaw : null;
  const duration = String(req.query.duration || '').trim().toLowerCase();
  const month = String(req.query.month || '').trim();
  const featured = String(req.query.featured || '').trim().toLowerCase() === 'true';
  const sort = String(req.query.sort || 'recommended').trim().toLowerCase();
  const limit = parseLimit(req.query.limit, 50, 100);
  const offset = parseOffset(req.query.offset);

  const destRows = db.prepare("SELECT id, name, best_time FROM destinations WHERE status = 'published'").all() as {
    id: string;
    name: string;
    best_time: string;
  }[];
  const destMap = new Map(destRows.map((d) => [d.id, d]));

  const rows = db.prepare("SELECT * FROM travel_packages WHERE status = 'published' ORDER BY sort_order ASC").all() as Record<string, unknown>[];
  let items = rows.map(mapPackage);

  if (featured) items = items.filter((p) => p.featured);
  if (destination) items = items.filter((p) => String(p.destinationId).toLowerCase() === destination);
  if (region) items = items.filter((p) => String(p.region).toLowerCase() === region);
  if (type) items = items.filter((p) => String(p.type).toLowerCase() === type);
  if (style) items = items.filter((p) => p.travelStyles.some((s) => s.toLowerCase() === style) || String(p.category).toLowerCase() === style);
  if (minPrice !== null) items = items.filter((p) => Number(p.priceFromINR) >= minPrice);
  if (maxPrice !== null) items = items.filter((p) => Number(p.priceFromINR) <= maxPrice);
  if (minPrice === null && maxPrice === null) {
    if (budget === 'under-100k') items = items.filter((p) => Number(p.priceFromINR) < 100000);
    if (budget === '100k-200k') items = items.filter((p) => Number(p.priceFromINR) >= 100000 && Number(p.priceFromINR) <= 200000);
    if (budget === 'over-200k') items = items.filter((p) => Number(p.priceFromINR) > 200000);
  }
  if (duration === 'short') items = items.filter((p) => Number(p.durationDays) <= 5);
  if (duration === 'week') items = items.filter((p) => Number(p.durationDays) >= 6 && Number(p.durationDays) <= 8);
  if (duration === 'long') items = items.filter((p) => Number(p.durationDays) >= 9);
  if (month) {
    items = items.filter((p) => {
      const dest = destMap.get(String(p.destinationId));
      return dest ? isRecommendedMonth(dest.best_time, month) : false;
    });
  }
  if (q) {
    items = items.filter((p) => {
      const destName = destMap.get(String(p.destinationId))?.name || '';
      return `${p.title} ${destName} ${p.country} ${p.region} ${p.category} ${p.summary} ${p.highlights.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }

  if (sort === 'low') items.sort((a, b) => Number(a.priceFromINR) - Number(b.priceFromINR));
  else if (sort === 'high') items.sort((a, b) => Number(b.priceFromINR) - Number(a.priceFromINR));
  else if (sort === 'duration') items.sort((a, b) => Number(a.durationDays) - Number(b.durationDays));
  else if (sort === 'duration-desc') items.sort((a, b) => Number(b.durationDays) - Number(a.durationDays));
  else if (sort === 'alpha') items.sort((a, b) => String(a.title).localeCompare(String(b.title)));
  else items.sort((a, b) => Number(b.featured) - Number(a.featured));

  return res.json({
    total: items.length,
    limit,
    offset,
    items: items.slice(offset, offset + limit),
  });
});

router.get('/packages/:slug', publicCache, (req, res) => {
  const row = db
    .prepare("SELECT * FROM travel_packages WHERE slug = ? AND status = 'published'")
    .get(req.params.slug) as Record<string, unknown> | undefined;
  if (!row) return res.status(404).json({ error: 'Package not found.' });
  const pkg = mapPackage(row);
  const destRow = db
    .prepare("SELECT * FROM destinations WHERE id = ? AND status = 'published'")
    .get(row.destination_id as string) as Record<string, unknown> | undefined;

  const others = (
    db
      .prepare("SELECT * FROM travel_packages WHERE status = 'published' AND id != ? LIMIT 12")
      .all(row.id as string) as Record<string, unknown>[]
  ).map(mapPackage);
  const similar = others
    .filter((o) => o.travelStyles.some((s) => pkg.travelStyles.includes(s)) || o.region === pkg.region)
    .slice(0, 3);

  return res.json({
    package: pkg,
    destination: destRow ? mapDestination(destRow) : null,
    recommendations: similar,
  });
});

router.get('/categories', publicCache, (_req, res) => {
  const rows = db
    .prepare("SELECT id, title, description, image FROM travel_categories WHERE status = 'published' ORDER BY sort_order ASC")
    .all();
  return res.json({ items: rows });
});

router.get('/journal', publicCache, (_req, res) => {
  const rows = db
    .prepare("SELECT * FROM journal_articles WHERE status = 'published' ORDER BY created_at DESC")
    .all() as Record<string, unknown>[];
  return res.json({
    items: rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      category: r.category,
      image: r.image,
      readingTime: r.reading_time,
      excerpt: r.excerpt,
      body: parseJson(r.body_json as string, []),
      tips: parseJson(r.tips_json as string, []),
    })),
  });
});

router.get('/journal/:slug', publicCache, (req, res) => {
  const r = db
    .prepare("SELECT * FROM journal_articles WHERE slug = ? AND status = 'published'")
    .get(req.params.slug) as Record<string, unknown> | undefined;
  if (!r) return res.status(404).json({ error: 'Article not found.' });
  return res.json({
    article: {
      slug: r.slug,
      title: r.title,
      category: r.category,
      image: r.image,
      readingTime: r.reading_time,
      excerpt: r.excerpt,
      body: parseJson(r.body_json as string, []),
      tips: parseJson(r.tips_json as string, []),
    },
  });
});

router.get('/settings/public', publicCache, (_req, res) => {
  const rows = db.prepare('SELECT key, value_json FROM business_settings').all() as { key: string; value_json: string }[];
  const out: Record<string, unknown> = {};
  for (const r of rows) out[r.key] = parseJson(r.value_json, null);
  return res.json({ settings: out });
});

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(254),
  consentGiven: z.coerce.boolean().refine(Boolean, 'Please confirm subscription consent.'),
});

router.post('/newsletter', newsletterLimit, (req, res) => {
  const parsed = subscribeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid subscription request.' });
  }
  const existing = db
    .prepare('SELECT id, status FROM newsletter_subscriptions WHERE email = ?')
    .get(parsed.data.email) as { id: number; status: string } | undefined;

  if (existing && existing.status === 'subscribed') {
    return res.status(200).json({ subscribed: true, status: 'already_subscribed' });
  }

  const { hash } = createOpaqueToken();
  const now = new Date().toISOString();
  if (existing) {
    db.prepare(
      "UPDATE newsletter_subscriptions SET status = 'subscribed', consent_given = 1, consent_at = ?, unsubscribe_token_hash = ?, updated_at = ? WHERE id = ?",
    ).run(now, hash, now, existing.id);
    return res.status(200).json({ subscribed: true, status: 'resubscribed' });
  }

  db.prepare(
    "INSERT INTO newsletter_subscriptions (email, consent_given, consent_at, status, unsubscribe_token_hash, updated_at) VALUES (?, 1, ?, 'subscribed', ?, ?)",
  ).run(parsed.data.email, now, hash, now);
  return res.status(201).json({ subscribed: true, status: 'subscribed' });
});

const unsubSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  token: z.string().trim().min(16).max(128).optional(),
});

router.post('/newsletter/unsubscribe', newsletterLimit, (req, res) => {
  const parsed = unsubSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid unsubscribe request.' });
  const row = db
    .prepare('SELECT id, unsubscribe_token_hash FROM newsletter_subscriptions WHERE email = ?')
    .get(parsed.data.email) as { id: number; unsubscribe_token_hash: string } | undefined;
  if (!row) return res.status(200).json({ unsubscribed: true });
  if (parsed.data.token && sha256(parsed.data.token) !== row.unsubscribe_token_hash) {
    return res.status(403).json({ error: 'Invalid unsubscribe token.' });
  }
  db.prepare("UPDATE newsletter_subscriptions SET status = 'unsubscribed', updated_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    row.id,
  );
  return res.json({ unsubscribed: true });
});

export default router;
