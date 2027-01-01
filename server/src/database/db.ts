import Database from 'better-sqlite3';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { getDemoContext } from '../demo/demoContext';
import { initCrmSchema } from './crmSchema';
import { initRevenueSchema } from './revenueSchema';

const file = resolve(process.env.DB_PATH || 'server/data/aurelia.sqlite');
mkdirSync(dirname(file), { recursive: true });
export const prodDb = new Database(file);
prodDb.pragma('journal_mode = WAL');
prodDb.pragma('foreign_keys = ON');

/**
 * Dynamic request-scoped DB facade.
 * Always resolves to `prodDb` unless executing strictly inside an authenticated
 * isolated demo session (`demoStorage.run({ sessionId, db: sessionDb }, ...)`).
 */
export const db: Database.Database = new Proxy(prodDb, {
  get(_target, prop) {
    const active = getDemoContext()?.db ?? prodDb;
    const value = Reflect.get(active, prop, active);
    return typeof value === 'function' ? value.bind(active) : value;
  },
});

export function initFullSchema(target: Database.Database) {
  target.pragma('journal_mode = WAL');
  target.pragma('foreign_keys = ON');
  target.exec(`
  CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_number TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    destination TEXT,
    package_id TEXT,
    departure_city TEXT,
    travel_date TEXT,
    adults INTEGER NOT NULL DEFAULT 2,
    children INTEGER NOT NULL DEFAULT 0,
    budget_min INTEGER,
    budget_max INTEGER,
    travel_style TEXT,
    message TEXT,
    contact_preference TEXT,
    consent_given INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS itinerary_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    enquiry_id INTEGER NOT NULL UNIQUE REFERENCES enquiries(id) ON DELETE CASCADE,
    destinations TEXT NOT NULL,
    date_flexibility TEXT,
    travel_duration TEXT,
    preferences TEXT,
    special_occasion TEXT,
    requirements TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS staff_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'travel_consultant',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token_hash TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    communication_preference TEXT NOT NULL DEFAULT 'Email',
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS destinations (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    region TEXT NOT NULL,
    domestic INTEGER NOT NULL DEFAULT 0,
    image TEXT NOT NULL,
    tagline TEXT NOT NULL,
    intro TEXT NOT NULL,
    best_time TEXT NOT NULL,
    duration TEXT NOT NULL,
    experiences_json TEXT NOT NULL,
    tip TEXT NOT NULL,
    styles_json TEXT NOT NULL,
    coordinates TEXT NOT NULL,
    practical_json TEXT,
    status TEXT NOT NULL DEFAULT 'published',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS travel_packages (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    destination_id TEXT NOT NULL REFERENCES destinations(id) ON DELETE RESTRICT,
    country TEXT NOT NULL,
    region TEXT NOT NULL,
    type TEXT NOT NULL,
    duration_days INTEGER NOT NULL,
    duration_nights INTEGER NOT NULL,
    price_from_inr INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    category TEXT NOT NULL,
    travel_styles_json TEXT NOT NULL,
    hero_image TEXT NOT NULL,
    gallery_json TEXT NOT NULL,
    highlights_json TEXT NOT NULL,
    inclusions_json TEXT NOT NULL,
    exclusions_json TEXT NOT NULL,
    itinerary_json TEXT NOT NULL,
    route_json TEXT,
    hotel_category TEXT NOT NULL,
    transfer_included INTEGER NOT NULL DEFAULT 1,
    meals_included TEXT NOT NULL,
    flight_included INTEGER NOT NULL DEFAULT 0,
    visa_information TEXT NOT NULL,
    faq_json TEXT NOT NULL,
    featured INTEGER NOT NULL DEFAULT 0,
    sample_pricing INTEGER NOT NULL DEFAULT 1,
    summary TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'published',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS travel_categories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS journal_articles (
    slug TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    image TEXT NOT NULL,
    reading_time INTEGER NOT NULL,
    excerpt TEXT NOT NULL,
    body_json TEXT NOT NULL,
    tips_json TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'published',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    consent_given INTEGER NOT NULL DEFAULT 0,
    consent_at TEXT,
    status TEXT NOT NULL DEFAULT 'subscribed',
    unsubscribe_token_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS media_assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    storage_key TEXT NOT NULL UNIQUE,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    byte_size INTEGER NOT NULL DEFAULT 0,
    alt_text TEXT NOT NULL DEFAULT '',
    is_conceptual INTEGER NOT NULL DEFAULT 0,
    uploaded_by INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS business_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
    actor_email TEXT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    metadata_json TEXT,
    request_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_enquiries_status_created ON enquiries(status, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_enquiries_type ON enquiries(type);
  CREATE INDEX IF NOT EXISTS idx_enquiries_package_id ON enquiries(package_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
  CREATE INDEX IF NOT EXISTS idx_destinations_status_region ON destinations(status, region);
  CREATE INDEX IF NOT EXISTS idx_packages_status_dest ON travel_packages(status, destination_id);
  CREATE INDEX IF NOT EXISTS idx_packages_status_price ON travel_packages(status, price_from_inr);
  CREATE INDEX IF NOT EXISTS idx_packages_status_featured ON travel_packages(status, featured, sort_order);
  CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
  CREATE INDEX IF NOT EXISTS idx_newsletter_status ON newsletter_subscriptions(status);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
`);

  initCrmSchema(target);
  initRevenueSchema(target);
}

initFullSchema(prodDb);

export function createReference() {
  const stamp = new Date().toISOString().slice(2, 10).replaceAll('-', '');
  const suffix = randomBytes(4).toString('hex').toUpperCase();
  return `AJ-${stamp}-${suffix}`;
}

export function checkDatabaseHealth(): boolean {
  try {
    db.prepare('SELECT 1 AS ok').get();
    return true;
  } catch {
    return false;
  }
}

export function closeDatabase() {
  try {
    db.pragma('wal_checkpoint(TRUNCATE)');
  } catch {
    // Ignore checkpoint errors during shutdown
  }
  try {
    db.close();
  } catch {
    // Ignore already-closed DB
  }
}
