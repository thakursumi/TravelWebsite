import type Database from 'better-sqlite3';

export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED'] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export const QUOTATION_STATUSES = [
  'draft',
  'ready_for_review',
  'sent',
  'viewed',
  'accepted',
  'declined',
  'expired',
  'revised',
  'cancelled',
] as const;

export const BOOKING_STATUSES = [
  'pending_approval',
  'awaiting_payment',
  'payment_received',
  'under_processing',
  'supplier_confirmation_pending',
  'confirmed',
  'travel_in_progress',
  'completed',
  'cancellation_requested',
  'cancelled',
] as const;

export const PAYMENT_STATUSES = [
  'created',
  'pending',
  'authorized',
  'captured',
  'failed',
  'cancelled',
  'partially_refunded',
  'refunded',
] as const;

export function initRevenueSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS quotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      version INTEGER NOT NULL DEFAULT 1,
      parent_quotation_id INTEGER REFERENCES quotations(id) ON DELETE SET NULL,
      enquiry_ref TEXT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      package_id TEXT,
      assigned_to_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      destinations_json TEXT NOT NULL DEFAULT '[]',
      travel_start_date TEXT NOT NULL DEFAULT '',
      travel_end_date TEXT NOT NULL DEFAULT '',
      adults INTEGER NOT NULL DEFAULT 2,
      children INTEGER NOT NULL DEFAULT 0,
      itinerary_json TEXT NOT NULL DEFAULT '[]',
      accommodations_json TEXT NOT NULL DEFAULT '[]',
      transportation TEXT NOT NULL DEFAULT '',
      experiences_json TEXT NOT NULL DEFAULT '[]',
      inclusions_json TEXT NOT NULL DEFAULT '[]',
      exclusions_json TEXT NOT NULL DEFAULT '[]',
      currency TEXT NOT NULL DEFAULT 'INR',
      line_items_json TEXT NOT NULL DEFAULT '[]',
      subtotal_minor INTEGER NOT NULL DEFAULT 0,
      discount_minor INTEGER NOT NULL DEFAULT 0,
      tax_label TEXT NOT NULL DEFAULT '',
      tax_rate_bps INTEGER NOT NULL DEFAULT 0,
      tax_minor INTEGER NOT NULL DEFAULT 0,
      total_minor INTEGER NOT NULL DEFAULT 0,
      deposit_minor INTEGER NOT NULL DEFAULT 0,
      balance_minor INTEGER NOT NULL DEFAULT 0,
      valid_until TEXT NOT NULL DEFAULT '',
      terms TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      delivery_status TEXT NOT NULL DEFAULT 'not_sent',
      access_token_hash TEXT UNIQUE,
      access_token_expires_at TEXT,
      access_token_revoked_at TEXT,
      accepted_at TEXT,
      accepted_version INTEGER,
      accepted_name TEXT,
      accepted_consent INTEGER NOT NULL DEFAULT 0,
      declined_reason TEXT NOT NULL DEFAULT '',
      revision_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quotation_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
      version INTEGER NOT NULL,
      snapshot_json TEXT NOT NULL,
      currency TEXT NOT NULL,
      total_minor INTEGER NOT NULL,
      created_by_email TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(quotation_id, version)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      enquiry_ref TEXT,
      quotation_id INTEGER NOT NULL UNIQUE REFERENCES quotations(id) ON DELETE RESTRICT,
      quotation_ref TEXT NOT NULL,
      quotation_version INTEGER NOT NULL,
      destination TEXT NOT NULL,
      travel_start_date TEXT NOT NULL DEFAULT '',
      travel_end_date TEXT NOT NULL DEFAULT '',
      adults INTEGER NOT NULL DEFAULT 2,
      children INTEGER NOT NULL DEFAULT 0,
      itinerary_snapshot_json TEXT NOT NULL DEFAULT '[]',
      confirmed_services_json TEXT NOT NULL DEFAULT '[]',
      currency TEXT NOT NULL DEFAULT 'INR',
      total_minor INTEGER NOT NULL,
      amount_received_minor INTEGER NOT NULL DEFAULT 0,
      refunded_minor INTEGER NOT NULL DEFAULT 0,
      outstanding_minor INTEGER NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      booking_status TEXT NOT NULL DEFAULT 'awaiting_payment',
      supplier_confirmed INTEGER NOT NULL DEFAULT 0,
      assigned_to_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      notes TEXT NOT NULL DEFAULT '',
      cancellation_reason TEXT NOT NULL DEFAULT '',
      cancellation_charges_minor INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS payment_schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      due_date TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL,
      expected_minor INTEGER NOT NULL,
      paid_minor INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
      schedule_id INTEGER REFERENCES payment_schedules(id) ON DELETE SET NULL,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      provider TEXT NOT NULL,
      provider_order_id TEXT UNIQUE,
      provider_payment_id TEXT UNIQUE,
      currency TEXT NOT NULL,
      expected_minor INTEGER NOT NULL,
      received_minor INTEGER NOT NULL DEFAULT 0,
      refunded_minor INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'created',
      method TEXT NOT NULL DEFAULT '',
      is_verified INTEGER NOT NULL DEFAULT 0,
      idempotency_key TEXT UNIQUE,
      recorded_by_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      offline_note TEXT NOT NULL DEFAULT '',
      receipt_number TEXT,
      error_message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS refunds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
      provider_refund_id TEXT UNIQUE,
      currency TEXT NOT NULL,
      amount_minor INTEGER NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'requested',
      requested_by_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      approved_by_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      idempotency_key TEXT UNIQUE,
      error_message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_quotations_status ON quotations(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_quotations_enquiry ON quotations(enquiry_ref);
    CREATE INDEX IF NOT EXISTS idx_quotations_token ON quotations(access_token_hash);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(booking_status, payment_status);
    CREATE INDEX IF NOT EXISTS idx_bookings_enquiry ON bookings(enquiry_ref);
    CREATE INDEX IF NOT EXISTS idx_schedules_booking ON payment_schedules(booking_id, sort_order);
    CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(provider_order_id);
    CREATE INDEX IF NOT EXISTS idx_refunds_payment ON refunds(payment_id);
  `);

  // Update Workflow E description now that Quotations module exists
  db.prepare(
    "UPDATE automation_workflows SET name = 'Workflow E: Quotation sent follow-up task', config_json = ? WHERE key = 'quotation_followup_task'",
  ).run(JSON.stringify({ note: 'Creates a follow-up task automatically when a quotation is published/sent.' }));
}
