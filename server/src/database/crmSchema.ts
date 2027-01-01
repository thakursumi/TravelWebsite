import type Database from 'better-sqlite3';

export const LEAD_STATUSES = [
  'new',
  'contact_pending',
  'contacted',
  'requirements_received',
  'qualified',
  'quotation_pending',
  'quotation_sent',
  'negotiation',
  'follow_up',
  'converted',
  'lost',
  'closed',
  'archived',
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEGACY_STATUS_MAP: Record<string, LeadStatus> = {
  reviewing: 'contact_pending',
  quoted: 'quotation_sent',
  won: 'converted',
};

export function normalizeLeadStatus(raw: string): LeadStatus | null {
  const lowered = raw.trim().toLowerCase();
  if (lowered in LEGACY_STATUS_MAP) return LEGACY_STATUS_MAP[lowered];
  return (LEAD_STATUSES as readonly string[]).includes(lowered) ? (lowered as LeadStatus) : null;
}

export const LEAD_SOURCES = [
  'homepage',
  'destination_page',
  'package_page',
  'planner',
  'contact_page',
  'quick_enquiry',
  'manual',
  'website',
] as const;

export const LEAD_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;

function ensureColumn(db: Database.Database, table: string, column: string, ddl: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
  }
}

export function initCrmSchema(db: Database.Database) {
  // Backward-compatible extensions to existing Phase 09/10 tables
  ensureColumn(db, 'enquiries', 'internal_notes', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'enquiries', 'customer_id', 'INTEGER REFERENCES customers(id) ON DELETE SET NULL');
  ensureColumn(db, 'enquiries', 'assigned_to_user_id', 'INTEGER REFERENCES staff_users(id) ON DELETE SET NULL');
  ensureColumn(db, 'enquiries', 'priority', "TEXT NOT NULL DEFAULT 'normal'");
  ensureColumn(db, 'enquiries', 'source', "TEXT NOT NULL DEFAULT 'website'");
  ensureColumn(db, 'enquiries', 'first_response_at', 'TEXT');
  ensureColumn(db, 'enquiries', 'last_activity_at', 'TEXT');
  ensureColumn(db, 'enquiries', 'idempotency_key', 'TEXT');
  ensureColumn(db, 'enquiries', 'whatsapp_opt_in', 'INTEGER NOT NULL DEFAULT 0');

  ensureColumn(db, 'staff_users', 'specializations_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'staff_users', 'is_available', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'staff_users', 'max_active_leads', 'INTEGER NOT NULL DEFAULT 25');

  ensureColumn(db, 'customers', 'enquiry_contact_opt_in', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'customers', 'whatsapp_opt_in', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'customers', 'whatsapp_opt_out_at', 'TEXT');
  ensureColumn(db, 'customers', 'marketing_email_opt_in', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'customers', 'marketing_whatsapp_opt_in', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'customers', 'unsubscribed_email_at', 'TEXT');
  ensureColumn(db, 'customers', 'email_suppressed_reason', "TEXT NOT NULL DEFAULT ''");

  // Normalize any legacy Phase 10 statuses into canonical Phase 11 statuses safely
  db.exec(`
    UPDATE enquiries SET status = 'contact_pending' WHERE status = 'reviewing';
    UPDATE enquiries SET status = 'quotation_sent' WHERE status = 'quoted';
    UPDATE enquiries SET status = 'converted' WHERE status = 'won';
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS crm_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enquiry_ref TEXT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      assigned_to_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      created_by_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      task_type TEXT NOT NULL DEFAULT 'contact_customer',
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'normal',
      due_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      completed_at TEXT,
      reminded_at TEXT,
      overdue_notified_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      entity_type TEXT,
      entity_id TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      read_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lead_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enquiry_ref TEXT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      event_type TEXT NOT NULL,
      actor_type TEXT NOT NULL DEFAULT 'system',
      actor_email TEXT,
      summary TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enquiry_ref TEXT,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      channel TEXT NOT NULL,
      direction TEXT NOT NULL,
      purpose TEXT NOT NULL DEFAULT 'transactional',
      template_key TEXT,
      recipient TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT '',
      body_preview TEXT NOT NULL DEFAULT '',
      provider TEXT NOT NULL DEFAULT 'none',
      provider_message_id TEXT,
      status TEXT NOT NULL DEFAULT 'queued',
      error_message TEXT NOT NULL DEFAULT '',
      idempotency_key TEXT UNIQUE,
      sent_by_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      is_unread INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS webhook_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      external_event_id TEXT NOT NULL UNIQUE,
      event_type TEXT NOT NULL,
      signature_valid INTEGER NOT NULL DEFAULT 0,
      processed_at TEXT,
      payload_summary_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS assignment_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'round_robin',
      enabled INTEGER NOT NULL DEFAULT 1,
      config_json TEXT NOT NULL DEFAULT '{}',
      last_assigned_user_id INTEGER REFERENCES staff_users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS automation_workflows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      trigger_event TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      delay_minutes INTEGER NOT NULL DEFAULT 0,
      max_retries INTEGER NOT NULL DEFAULT 3,
      config_json TEXT NOT NULL DEFAULT '{}',
      last_run_at TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS background_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workflow_key TEXT,
      job_type TEXT NOT NULL,
      payload_json TEXT NOT NULL DEFAULT '{}',
      dedupe_key TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'pending',
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 3,
      next_run_at TEXT NOT NULL,
      last_error TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_enquiries_idempotency ON enquiries(idempotency_key) WHERE idempotency_key IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_enquiries_assigned ON enquiries(assigned_to_user_id, status);
    CREATE INDEX IF NOT EXISTS idx_enquiries_source ON enquiries(source);
    CREATE INDEX IF NOT EXISTS idx_enquiries_customer ON enquiries(customer_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_assignee_status_due ON crm_tasks(assigned_to_user_id, status, due_at);
    CREATE INDEX IF NOT EXISTS idx_tasks_enquiry ON crm_tasks(enquiry_ref);
    CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_activities_enquiry ON lead_activities(enquiry_ref, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_activities_customer ON lead_activities(customer_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_enquiry ON messages(enquiry_ref, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_provider_id ON messages(provider_message_id);
    CREATE INDEX IF NOT EXISTS idx_jobs_status_next ON background_jobs(status, next_run_at);
    CREATE INDEX IF NOT EXISTS idx_webhooks_provider_created ON webhook_events(provider, created_at DESC);
  `);

  // Seed default assignment rule idempotently
  const ruleCount = (db.prepare('SELECT COUNT(*) AS c FROM assignment_rules').get() as { c: number }).c;
  if (ruleCount === 0) {
    db.prepare(
      "INSERT INTO assignment_rules (name, mode, enabled, config_json) VALUES (?, 'round_robin', 1, ?)",
    ).run('Default Lead Routing', JSON.stringify({ preferSpecialization: true, fallbackToRoundRobin: true }));
  }

  // Seed canonical backend automation workflows idempotently (Workflow E disabled honestly until Quotations module exists)
  const workflows: Array<[string, string, string, number, number, number, string]> = [
    ['new_enquiry_intake', 'Workflow A: New enquiry intake & acknowledgement', 'enquiry.created', 1, 0, 3, JSON.stringify({ emailTemplate: 'enquiry_acknowledgement', notifyAdmin: true })],
    ['followup_due_reminder', 'Workflow B: Follow-up due & overdue alerts', 'task.due', 1, 0, 2, JSON.stringify({ scanIntervalMinutes: 5 })],
    ['unassigned_lead_alert', 'Workflow C: Unassigned lead admin escalation', 'lead.unassigned', 1, 0, 2, JSON.stringify({ notifyRoles: ['super_admin', 'admin'] })],
    ['communication_failure_retry', 'Workflow D: Communication failure retry & alert', 'message.failed', 1, 5, 3, JSON.stringify({ backoffBaseSeconds: 30 })],
    ['quotation_followup_task', 'Workflow E: Quotation sent follow-up (pending module)', 'quotation.sent', 0, 1440, 2, JSON.stringify({ note: 'Inactive until Quotations module is implemented.' })],
    ['customer_reply_notify', 'Workflow F: Inbound reply activity & consultant alert', 'message.inbound', 1, 0, 2, JSON.stringify({ detectOptOut: true })],
  ];
  const insertWf = db.prepare(`
    INSERT OR IGNORE INTO automation_workflows (key, name, trigger_event, enabled, delay_minutes, max_retries, config_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const wf of workflows) insertWf.run(...wf);

  // Seed business_timezone setting if absent
  db.prepare(
    "INSERT OR IGNORE INTO business_settings (key, value_json) VALUES ('business_timezone', '\"Asia/Kolkata\"')",
  ).run();
}
