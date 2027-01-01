import { db } from '../database/db';

export function logLeadActivity(params: {
  enquiryRef?: string | null;
  customerId?: number | null;
  eventType: string;
  actorType?: 'staff' | 'system' | 'customer' | 'webhook';
  actorEmail?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}) {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO lead_activities (enquiry_ref, customer_id, event_type, actor_type, actor_email, summary, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    params.enquiryRef || null,
    params.customerId || null,
    params.eventType,
    params.actorType || 'system',
    params.actorEmail || null,
    params.summary,
    JSON.stringify(params.metadata || {}),
    now,
  );
  if (params.enquiryRef) {
    db.prepare('UPDATE enquiries SET last_activity_at = ?, updated_at = ? WHERE reference_number = ?').run(now, now, params.enquiryRef);
  }
}

export function createNotification(params: {
  userId: number;
  eventType: string;
  title: string;
  body?: string;
  entityType?: string;
  entityId?: string;
}) {
  db.prepare(
    `INSERT INTO notifications (user_id, event_type, title, body, entity_type, entity_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(params.userId, params.eventType, params.title, params.body || '', params.entityType || null, params.entityId || null);
}

export function notifyActiveAdmins(params: {
  eventType: string;
  title: string;
  body?: string;
  entityType?: string;
  entityId?: string;
}) {
  const admins = db
    .prepare("SELECT id FROM staff_users WHERE role IN ('super_admin', 'admin') AND status = 'active'")
    .all() as { id: number }[];
  for (const a of admins) createNotification({ userId: a.id, ...params });
}

/**
 * Safe customer resolution: associates strictly by exact normalized email match.
 * Never merges distinct email identities on fuzzy names, and never infers marketing opt-in.
 */
export function resolveOrCreateCustomer(input: {
  fullName: string;
  email: string;
  phone: string;
  contactPreference: 'Email' | 'Phone' | 'WhatsApp';
}): number {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = db
    .prepare("SELECT id, whatsapp_opt_in, whatsapp_opt_out_at FROM customers WHERE lower(email) = ? AND status != 'deleted' LIMIT 1")
    .get(normalizedEmail) as { id: number; whatsapp_opt_in: number; whatsapp_opt_out_at: string | null } | undefined;

  if (existing) {
    // Only upgrade transactional whatsapp_opt_in if user explicitly picked WhatsApp and hasn't opted out
    if (input.contactPreference === 'WhatsApp' && !existing.whatsapp_opt_out_at && !existing.whatsapp_opt_in) {
      db.prepare('UPDATE customers SET whatsapp_opt_in = 1, updated_at = ? WHERE id = ?').run(new Date().toISOString(), existing.id);
    }
    return existing.id;
  }

  const res = db
    .prepare(
      `INSERT INTO customers (full_name, email, phone, communication_preference, enquiry_contact_opt_in, whatsapp_opt_in, marketing_email_opt_in, marketing_whatsapp_opt_in, status)
       VALUES (?, ?, ?, ?, 1, ?, 0, 0, 'active')`,
    )
    .run(input.fullName.trim(), normalizedEmail, input.phone.trim(), input.contactPreference, input.contactPreference === 'WhatsApp' ? 1 : 0);
  return Number(res.lastInsertRowid);
}

interface CandidateStaff {
  id: number;
  email: string;
  full_name: string;
  role: string;
  specializations_json: string;
  max_active_leads: number;
  active_count: number;
}

function runAssignImmediate(enquiryRef: string, destination: string, travelStyle: string): CandidateStaff | null {
  const tx = db.transaction((ref: string, dest: string, style: string): CandidateStaff | null => {
    const rule = db
      .prepare('SELECT id, mode, enabled, config_json, last_assigned_user_id FROM assignment_rules WHERE enabled = 1 ORDER BY id ASC LIMIT 1')
      .get() as { id: number; mode: string; enabled: number; config_json: string; last_assigned_user_id: number | null } | undefined;

    if (!rule || rule.mode === 'manual') return null;

    const candidates = db
      .prepare(
        `SELECT u.id, u.email, u.full_name, u.role, u.specializations_json, u.max_active_leads,
                (SELECT COUNT(*) FROM enquiries e WHERE e.assigned_to_user_id = u.id AND e.status NOT IN ('converted','lost','closed','archived')) AS active_count
         FROM staff_users u
         WHERE u.status = 'active'
           AND u.is_available = 1
           AND u.role IN ('travel_consultant', 'admin', 'super_admin')
         ORDER BY u.id ASC`,
      )
      .all() as CandidateStaff[];

    const eligible = candidates.filter((c) => c.active_count < Math.max(1, c.max_active_leads));
    if (eligible.length === 0) return null;

    let chosen: CandidateStaff | undefined;
    const destNorm = dest.trim().toLowerCase();
    const styleNorm = style.trim().toLowerCase();

    if (rule.mode === 'destination' && destNorm) {
      chosen = eligible.find((c) => {
        try {
          const specs = (JSON.parse(c.specializations_json || '[]') as string[]).map((s) => s.toLowerCase());
          return specs.some((s) => destNorm.includes(s) || s.includes(destNorm));
        } catch {
          return false;
        }
      });
    } else if (rule.mode === 'style' && styleNorm) {
      chosen = eligible.find((c) => {
        try {
          const specs = (JSON.parse(c.specializations_json || '[]') as string[]).map((s) => s.toLowerCase());
          return specs.some((s) => styleNorm.includes(s) || s.includes(styleNorm));
        } catch {
          return false;
        }
      });
    }

    if (!chosen) {
      const lastId = rule.last_assigned_user_id ?? 0;
      chosen = eligible.find((c) => c.id > lastId) || eligible[0];
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE enquiries SET assigned_to_user_id = ?, updated_at = ? WHERE reference_number = ?').run(chosen.id, now, ref);
    db.prepare('UPDATE assignment_rules SET last_assigned_user_id = ?, updated_at = ? WHERE id = ?').run(chosen.id, now, rule.id);
    return chosen;
  });
  return tx.immediate(enquiryRef, destination, travelStyle);
}

export function enqueueJob(params: {
  workflowKey: string;
  jobType: string;
  payload: Record<string, unknown>;
  dedupeKey: string;
  delaySeconds?: number;
  maxAttempts?: number;
}) {
  const nextRun = new Date(Date.now() + Math.max(0, params.delaySeconds || 0) * 1000).toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO background_jobs (workflow_key, job_type, payload_json, dedupe_key, status, attempts, max_attempts, next_run_at)
     VALUES (?, ?, ?, ?, 'pending', 0, ?, ?)`,
  ).run(params.workflowKey, params.jobType, JSON.stringify(params.payload), params.dedupeKey, params.maxAttempts ?? 3, nextRun);
}

/**
 * Unified Workflow A executed reliably after enquiry persistence.
 * Never throws or rolls back the enquiry if email/WhatsApp is unconfigured or fails.
 */
export function processNewLeadWorkflow(params: {
  enquiryRef: string;
  fullName: string;
  email: string;
  phone: string;
  destination: string;
  packageId: string;
  travelDate: string;
  travelStyle: string;
  source: string;
  contactPreference: 'Email' | 'Phone' | 'WhatsApp';
}) {
  const customerId = resolveOrCreateCustomer({
    fullName: params.fullName,
    email: params.email,
    phone: params.phone,
    contactPreference: params.contactPreference,
  });

  db.prepare('UPDATE enquiries SET customer_id = ?, whatsapp_opt_in = ?, source = ? WHERE reference_number = ?').run(
    customerId,
    params.contactPreference === 'WhatsApp' ? 1 : 0,
    params.source || 'website',
    params.enquiryRef,
  );

  logLeadActivity({
    enquiryRef: params.enquiryRef,
    customerId,
    eventType: 'enquiry_submitted',
    actorType: 'customer',
    actorEmail: params.email.toLowerCase(),
    summary: `Enquiry submitted via ${params.source || 'website'} for ${params.destination || 'unspecified destination'}.`,
    metadata: { source: params.source, packageId: params.packageId || null },
  });

  const assigned = runAssignImmediate(params.enquiryRef, params.destination, params.travelStyle);
  if (assigned) {
    logLeadActivity({
      enquiryRef: params.enquiryRef,
      customerId,
      eventType: 'lead_assigned',
      actorType: 'system',
      summary: `Automatically assigned to ${assigned.full_name} (${assigned.role}).`,
      metadata: { assigneeId: assigned.id },
    });
    createNotification({
      userId: assigned.id,
      eventType: 'lead_assigned',
      title: `New lead assigned: ${params.enquiryRef}`,
      body: `${params.fullName} · ${params.destination || 'Unspecified'}`,
      entityType: 'enquiry',
      entityId: params.enquiryRef,
    });
  } else {
    logLeadActivity({
      enquiryRef: params.enquiryRef,
      customerId,
      eventType: 'lead_unassigned',
      actorType: 'system',
      summary: 'No eligible consultant available under active routing rules; awaiting manual assignment.',
    });
    const wfC = db.prepare("SELECT enabled FROM automation_workflows WHERE key = 'unassigned_lead_alert'").get() as { enabled: number } | undefined;
    if (!wfC || wfC.enabled) {
      notifyActiveAdmins({
        eventType: 'lead_unassigned',
        title: `Unassigned lead: ${params.enquiryRef}`,
        body: `${params.fullName} · ${params.destination || 'Unspecified'} needs assignment.`,
        entityType: 'enquiry',
        entityId: params.enquiryRef,
      });
    }
  }

  // Always notify admins of new enquiry reception
  notifyActiveAdmins({
    eventType: 'enquiry_received',
    title: `New enquiry: ${params.enquiryRef}`,
    body: `${params.fullName} (${params.source}) · ${params.destination || 'Unspecified'}`,
    entityType: 'enquiry',
    entityId: params.enquiryRef,
  });

  // Enqueue Workflow A customer acknowledgement email as a persistent background job
  const wfA = db.prepare("SELECT enabled, delay_minutes, max_retries FROM automation_workflows WHERE key = 'new_enquiry_intake'").get() as
    | { enabled: number; delay_minutes: number; max_retries: number }
    | undefined;
  if (!wfA || wfA.enabled) {
    enqueueJob({
      workflowKey: 'new_enquiry_intake',
      jobType: 'send_enquiry_acknowledgement',
      payload: {
        enquiryRef: params.enquiryRef,
        customerId,
        to: params.email.toLowerCase(),
        firstName: params.fullName.trim().split(/\s+/)[0] || params.fullName.trim(),
        destination: params.destination,
        packageName: params.packageId,
        travelMonth: params.travelDate,
        consultantName: assigned?.full_name || 'Aurelia Travel Desk',
      },
      dedupeKey: `ack:${params.enquiryRef}`,
      delaySeconds: (wfA?.delay_minutes || 0) * 60,
      maxAttempts: wfA?.max_retries || 3,
    });
  }

  return { customerId, assignedTo: assigned ? { id: assigned.id, fullName: assigned.full_name } : null };
}
