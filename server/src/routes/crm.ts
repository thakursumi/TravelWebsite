import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { recordAudit } from '../database/audit';
import { LEAD_PRIORITIES, LEAD_SOURCES, LEAD_STATUSES, normalizeLeadStatus } from '../database/crmSchema';
import { db } from '../database/db';
import { saveEnquiry } from '../database/enquiries';
import { requireAuth, requirePermission } from '../middleware/auth';
import { createNotification, logLeadActivity } from '../services/crmWorkflow';
import { EMAIL_TEMPLATE_CATALOG, renderEmailTemplate, type EmailTemplateKey } from '../services/emailTemplates';
import { runDueJobs } from '../services/jobRunner';
import { dispatchEmail, dispatchWhatsAppTemplate, getIntegrationsStatus } from '../services/providers';
import { getRazorpayPublicStatus } from '../services/razorpay';

export function createCrmRouter(authMw: RequestHandler = requireAuth) {
const router = Router();
router.use(authMw);

const TASK_TYPES = [
  'contact_customer',
  'gather_requirements',
  'prepare_itinerary',
  'prepare_quotation',
  'follow_up_quotation',
  'confirm_details',
  'resolve_question',
] as const;

const safeLimit = (raw: unknown, fallback = 50, max = 100) => {
  const n = Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, max) : fallback;
};
const safeOffset = (raw: unknown) => {
  const n = Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

// ---- ACTIVE STAFF LIST (minimal safe fields for assignee pickers) ----
router.get('/staff/assignable', requirePermission('enquiries:read'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.role, u.status, u.is_available, u.specializations_json, u.max_active_leads,
              (SELECT COUNT(*) FROM enquiries e WHERE e.assigned_to_user_id = u.id AND e.status NOT IN ('converted','lost','closed','archived')) AS active_leads
       FROM staff_users u
       WHERE u.status = 'active' AND u.role IN ('travel_consultant', 'admin', 'super_admin')
       ORDER BY u.full_name ASC`,
    )
    .all() as Record<string, unknown>[];
  return res.json({
    items: rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      role: r.role,
      isAvailable: Boolean(r.is_available),
      specializations: JSON.parse(String(r.specializations_json || '[]')),
      maxActiveLeads: r.max_active_leads,
      activeLeads: r.active_leads,
    })),
  });
});

// ---- ADVANCED CRM PIPELINE & LEAD WORKSPACE ----
router.get('/leads', requirePermission('enquiries:read'), (req, res) => {
  const statusRaw = String(req.query.status || '').trim();
  const status = statusRaw ? normalizeLeadStatus(statusRaw) : null;
  const priority = String(req.query.priority || '').trim();
  const source = String(req.query.source || '').trim();
  const destination = String(req.query.destination || '').trim().toLowerCase();
  const assignee = String(req.query.assignee || '').trim();
  const from = String(req.query.from || '').trim();
  const to = String(req.query.to || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const limit = safeLimit(req.query.limit, 100, 100);
  const offset = safeOffset(req.query.offset);

  const clauses: string[] = [];
  const params: unknown[] = [];
  if (status) {
    clauses.push('e.status = ?');
    params.push(status);
  }
  if (priority && (LEAD_PRIORITIES as readonly string[]).includes(priority)) {
    clauses.push('e.priority = ?');
    params.push(priority);
  }
  if (source && (LEAD_SOURCES as readonly string[]).includes(source)) {
    clauses.push('e.source = ?');
    params.push(source);
  }
  if (destination) {
    clauses.push("lower(COALESCE(e.destination, '')) LIKE ?");
    params.push(`%${destination}%`);
  }
  if (assignee === 'unassigned') {
    clauses.push('e.assigned_to_user_id IS NULL');
  } else if (/^\d+$/.test(assignee)) {
    clauses.push('e.assigned_to_user_id = ?');
    params.push(Number(assignee));
  }
  if (from && /^\d{4}-\d{2}-\d{2}/.test(from)) {
    clauses.push('e.created_at >= ?');
    params.push(from);
  }
  if (to && /^\d{4}-\d{2}-\d{2}/.test(to)) {
    clauses.push('e.created_at <= ?');
    params.push(`${to}T23:59:59Z`);
  }
  if (q) {
    clauses.push(
      "(lower(e.reference_number) LIKE ? OR lower(e.full_name) LIKE ? OR lower(e.email) LIKE ? OR lower(COALESCE(e.destination, '')) LIKE ? OR lower(COALESCE(e.package_id, '')) LIKE ?)",
    );
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = (db.prepare(`SELECT COUNT(*) AS c FROM enquiries e ${where}`).get(...params) as { c: number }).c;
  const rows = db
    .prepare(
      `SELECT e.reference_number, e.type, e.full_name, e.email, e.phone, e.destination, e.package_id,
              e.travel_date, e.adults, e.children, e.budget_min, e.budget_max, e.travel_style,
              e.message, e.internal_notes, e.contact_preference, e.status, e.priority, e.source,
              e.customer_id, e.assigned_to_user_id, e.whatsapp_opt_in, e.first_response_at,
              e.last_activity_at, e.created_at, e.updated_at,
              u.full_name AS assigned_to_name
       FROM enquiries e
       LEFT JOIN staff_users u ON u.id = e.assigned_to_user_id
       ${where}
       ORDER BY e.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, limit, offset);
  return res.json({ total, limit, offset, items: rows });
});

const manualLeadSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(24),
  destination: z.string().trim().max(240).default(''),
  packageId: z.string().trim().max(120).default(''),
  travelDate: z.string().trim().max(60).default(''),
  adults: z.coerce.number().int().min(1).max(20).default(2),
  children: z.coerce.number().int().min(0).max(20).default(0),
  travelStyle: z.string().trim().max(160).default(''),
  message: z.string().trim().max(3000).default(''),
  contactPreference: z.enum(['Email', 'Phone', 'WhatsApp']).default('Email'),
  priority: z.enum(LEAD_PRIORITIES).default('normal'),
});

router.post('/leads', requirePermission('enquiries:write'), (req, res) => {
  const parsed = manualLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid lead payload.' });
  }
  const saved = saveEnquiry({
    type: 'contact',
    fullName: parsed.data.fullName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    destination: parsed.data.destination,
    packageId: parsed.data.packageId,
    departureCity: '',
    travelDate: parsed.data.travelDate,
    adults: parsed.data.adults,
    children: parsed.data.children,
    travelStyle: parsed.data.travelStyle,
    message: parsed.data.message,
    contactPreference: parsed.data.contactPreference,
    consentGiven: true,
    source: 'manual',
    website: '',
  });
  db.prepare('UPDATE enquiries SET priority = ? WHERE reference_number = ?').run(parsed.data.priority, saved.referenceNumber);
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'lead.created_manual', 'enquiry', saved.referenceNumber, {}, res.locals.requestId);
  return res.status(201).json({ created: true, referenceNumber: saved.referenceNumber });
});

router.get('/leads/:ref', requirePermission('enquiries:read'), (req, res) => {
  const lead = db
    .prepare(
      `SELECT e.*, u.full_name AS assigned_to_name, u.email AS assigned_to_email
       FROM enquiries e
       LEFT JOIN staff_users u ON u.id = e.assigned_to_user_id
       WHERE e.reference_number = ?`,
    )
    .get(req.params.ref) as Record<string, unknown> | undefined;
  if (!lead) return res.status(404).json({ error: 'Lead not found.' });

  const itinerary = db.prepare('SELECT * FROM itinerary_requests WHERE enquiry_id = ?').get(lead.id as number) || null;
  const customer = lead.customer_id
    ? db
        .prepare(
          'SELECT id, full_name, email, phone, communication_preference, enquiry_contact_opt_in, whatsapp_opt_in, whatsapp_opt_out_at, marketing_email_opt_in, marketing_whatsapp_opt_in, unsubscribed_email_at, email_suppressed_reason FROM customers WHERE id = ?',
        )
        .get(lead.customer_id as number) || null
    : null;
  const tasks = db
    .prepare(
      `SELECT t.*, u.full_name AS assigned_to_name
       FROM crm_tasks t LEFT JOIN staff_users u ON u.id = t.assigned_to_user_id
       WHERE t.enquiry_ref = ? ORDER BY t.due_at ASC`,
    )
    .all(req.params.ref);
  const activities = db
    .prepare('SELECT * FROM lead_activities WHERE enquiry_ref = ? ORDER BY created_at DESC LIMIT 100')
    .all(req.params.ref);
  const messages = db
    .prepare('SELECT * FROM messages WHERE enquiry_ref = ? ORDER BY created_at DESC LIMIT 100')
    .all(req.params.ref);

  const { id: _internalId, ...safeLead } = lead;
  return res.json({ lead: safeLead, itinerary, customer, tasks, activities, messages });
});

const patchLeadSchema = z.object({
  status: z.string().trim().optional(),
  priority: z.enum(LEAD_PRIORITIES).optional(),
  assignedToUserId: z.number().int().positive().nullable().optional(),
  internalNotes: z.string().trim().max(3000).optional(),
});

router.patch('/leads/:ref', requirePermission('enquiries:write'), (req, res) => {
  const parsed = patchLeadSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid lead update payload.' });

  const cur = db
    .prepare('SELECT status, priority, assigned_to_user_id, internal_notes, customer_id, first_response_at, full_name FROM enquiries WHERE reference_number = ?')
    .get(req.params.ref) as
    | { status: string; priority: string; assigned_to_user_id: number | null; internal_notes: string; customer_id: number | null; first_response_at: string | null; full_name: string }
    | undefined;
  if (!cur) return res.status(404).json({ error: 'Lead not found.' });

  let nextStatus = cur.status;
  if (parsed.data.status !== undefined) {
    const norm = normalizeLeadStatus(parsed.data.status);
    if (!norm) return res.status(400).json({ error: `Invalid lead status. Use: ${LEAD_STATUSES.join(', ')}` });
    nextStatus = norm;
  }

  let nextAssignee = cur.assigned_to_user_id;
  if (parsed.data.assignedToUserId !== undefined) {
    if (parsed.data.assignedToUserId === null) {
      nextAssignee = null;
    } else {
      const target = db
        .prepare("SELECT id, full_name, status FROM staff_users WHERE id = ?")
        .get(parsed.data.assignedToUserId) as { id: number; full_name: string; status: string } | undefined;
      if (!target || target.status !== 'active') {
        return res.status(400).json({ error: 'Cannot assign lead to a missing or disabled staff account.' });
      }
      nextAssignee = target.id;
    }
  }

  const now = new Date().toISOString();
  const nextPriority = parsed.data.priority ?? cur.priority;
  const nextNotes = parsed.data.internalNotes ?? cur.internal_notes;
  const firstResponseAt = !cur.first_response_at && nextStatus !== 'new' ? now : cur.first_response_at;

  db.prepare(
    'UPDATE enquiries SET status = ?, priority = ?, assigned_to_user_id = ?, internal_notes = ?, first_response_at = ?, updated_at = ? WHERE reference_number = ?',
  ).run(nextStatus, nextPriority, nextAssignee, nextNotes, firstResponseAt, now, req.params.ref);

  const user = res.locals.user!;
  if (nextStatus !== cur.status) {
    logLeadActivity({
      enquiryRef: req.params.ref,
      customerId: cur.customer_id,
      eventType: 'status_changed',
      actorType: 'staff',
      actorEmail: user.email,
      summary: `Status moved from ${cur.status} to ${nextStatus}.`,
      metadata: { from: cur.status, to: nextStatus },
    });
  }
  if (nextPriority !== cur.priority) {
    logLeadActivity({
      enquiryRef: req.params.ref,
      customerId: cur.customer_id,
      eventType: 'priority_changed',
      actorType: 'staff',
      actorEmail: user.email,
      summary: `Priority changed from ${cur.priority} to ${nextPriority}.`,
    });
  }
  if (nextAssignee !== cur.assigned_to_user_id) {
    logLeadActivity({
      enquiryRef: req.params.ref,
      customerId: cur.customer_id,
      eventType: 'lead_assigned',
      actorType: 'staff',
      actorEmail: user.email,
      summary: nextAssignee ? `Reassigned lead to staff #${nextAssignee}.` : 'Unassigned lead.',
      metadata: { from: cur.assigned_to_user_id, to: nextAssignee },
    });
    if (nextAssignee) {
      createNotification({
        userId: nextAssignee,
        eventType: 'lead_assigned',
        title: `Lead assigned: ${req.params.ref}`,
        body: cur.full_name,
        entityType: 'enquiry',
        entityId: req.params.ref,
      });
    }
  }
  if (parsed.data.internalNotes !== undefined && parsed.data.internalNotes !== cur.internal_notes) {
    logLeadActivity({
      enquiryRef: req.params.ref,
      customerId: cur.customer_id,
      eventType: 'note_added',
      actorType: 'staff',
      actorEmail: user.email,
      summary: 'Updated internal CRM notes.',
    });
  }
  recordAudit({ id: user.id, email: user.email }, 'lead.updated', 'enquiry', req.params.ref, { status: nextStatus, priority: nextPriority, assignee: nextAssignee }, res.locals.requestId);
  return res.json({ updated: true, referenceNumber: req.params.ref, status: nextStatus, priority: nextPriority, assignedToUserId: nextAssignee });
});

// ---- TASKS ----
router.get('/tasks', requirePermission('tasks:read'), (req, res) => {
  const user = res.locals.user!;
  const scope = String(req.query.scope || 'all'); // mine | all | today | upcoming | overdue | completed
  const clauses: string[] = [];
  const params: unknown[] = [];
  const nowIso = new Date().toISOString();
  const todayEnd = `${nowIso.slice(0, 10)}T23:59:59.999Z`;

  if (scope === 'mine') {
    clauses.push('t.assigned_to_user_id = ?');
    params.push(user.id);
    clauses.push("t.status = 'pending'");
  } else if (scope === 'today') {
    clauses.push("t.status = 'pending' AND t.due_at >= ? AND t.due_at <= ?");
    params.push(`${nowIso.slice(0, 10)}T00:00:00.000Z`, todayEnd);
  } else if (scope === 'upcoming') {
    clauses.push("t.status = 'pending' AND t.due_at > ?");
    params.push(todayEnd);
  } else if (scope === 'overdue') {
    clauses.push("t.status = 'pending' AND t.due_at < ?");
    params.push(nowIso);
  } else if (scope === 'completed') {
    clauses.push("t.status = 'completed'");
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const items = db
    .prepare(
      `SELECT t.*, u.full_name AS assigned_to_name
       FROM crm_tasks t LEFT JOIN staff_users u ON u.id = t.assigned_to_user_id
       ${where}
       ORDER BY t.due_at ASC LIMIT 200`,
    )
    .all(...params);
  return res.json({ items });
});

const createTaskSchema = z.object({
  enquiryRef: z.string().trim().max(60).optional().nullable(),
  customerId: z.number().int().positive().optional().nullable(),
  assignedToUserId: z.number().int().positive().optional().nullable(),
  taskType: z.enum(TASK_TYPES).default('contact_customer'),
  title: z.string().trim().min(3).max(160),
  notes: z.string().trim().max(2000).default(''),
  priority: z.enum(LEAD_PRIORITIES).default('normal'),
  dueAt: z.string().trim().min(10).max(40),
});

router.post('/tasks', requirePermission('tasks:write'), (req, res) => {
  const parsed = createTaskSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid task.' });
  const dueDate = Date.parse(parsed.data.dueAt);
  if (!Number.isFinite(dueDate)) return res.status(400).json({ error: 'Invalid dueAt date.' });

  const user = res.locals.user!;
  const assignee = parsed.data.assignedToUserId ?? user.id;
  const assigneeRow = db.prepare('SELECT id, status FROM staff_users WHERE id = ?').get(assignee) as { id: number; status: string } | undefined;
  if (!assigneeRow || assigneeRow.status !== 'active') {
    return res.status(400).json({ error: 'Cannot assign task to a missing or disabled staff account.' });
  }
  const r = db
    .prepare(
      `INSERT INTO crm_tasks (enquiry_ref, customer_id, assigned_to_user_id, created_by_user_id, task_type, title, notes, priority, due_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      parsed.data.enquiryRef || null,
      parsed.data.customerId || null,
      assignee,
      user.id,
      parsed.data.taskType,
      parsed.data.title,
      parsed.data.notes,
      parsed.data.priority,
      new Date(dueDate).toISOString(),
    );
  const taskId = Number(r.lastInsertRowid);
  logLeadActivity({
    enquiryRef: parsed.data.enquiryRef,
    customerId: parsed.data.customerId,
    eventType: 'task_created',
    actorType: 'staff',
    actorEmail: user.email,
    summary: `Task created: ${parsed.data.title}.`,
    metadata: { taskId, dueAt: new Date(dueDate).toISOString() },
  });
  recordAudit({ id: user.id, email: user.email }, 'task.created', 'task', taskId, { enquiryRef: parsed.data.enquiryRef }, res.locals.requestId);
  return res.status(201).json({ id: taskId });
});

router.patch('/tasks/:id', requirePermission('tasks:write'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid task id.' });
  const cur = db.prepare('SELECT * FROM crm_tasks WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Task not found.' });

  const parsed = z
    .object({
      status: z.enum(['pending', 'completed', 'cancelled']).optional(),
      dueAt: z.string().trim().optional(),
      priority: z.enum(LEAD_PRIORITIES).optional(),
      notes: z.string().trim().max(2000).optional(),
      assignedToUserId: z.number().int().positive().nullable().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid task update.' });

  const now = new Date().toISOString();
  if (parsed.data.assignedToUserId !== undefined && parsed.data.assignedToUserId !== null) {
    const target = db.prepare('SELECT id, status FROM staff_users WHERE id = ?').get(parsed.data.assignedToUserId) as { id: number; status: string } | undefined;
    if (!target || target.status !== 'active') {
      return res.status(400).json({ error: 'Cannot assign task to a missing or disabled staff account.' });
    }
  }
  const nextStatus = parsed.data.status ?? String(cur.status);
  const nextDue = parsed.data.dueAt && Number.isFinite(Date.parse(parsed.data.dueAt)) ? new Date(Date.parse(parsed.data.dueAt)).toISOString() : String(cur.due_at);
  const completedAt = nextStatus === 'completed' ? now : cur.completed_at;
  const resetReminder = parsed.data.dueAt ? null : cur.reminded_at;
  const resetOverdue = parsed.data.dueAt ? null : cur.overdue_notified_at;

  db.prepare(
    'UPDATE crm_tasks SET status = ?, due_at = ?, priority = ?, notes = ?, assigned_to_user_id = ?, completed_at = ?, reminded_at = ?, overdue_notified_at = ?, updated_at = ? WHERE id = ?',
  ).run(
    nextStatus,
    nextDue,
    parsed.data.priority ?? cur.priority,
    parsed.data.notes ?? cur.notes,
    parsed.data.assignedToUserId !== undefined ? parsed.data.assignedToUserId : cur.assigned_to_user_id,
    completedAt,
    resetReminder,
    resetOverdue,
    now,
    id,
  );
  const user = res.locals.user!;
  if (nextStatus === 'completed' && cur.status !== 'completed') {
    logLeadActivity({
      enquiryRef: cur.enquiry_ref ? String(cur.enquiry_ref) : null,
      customerId: cur.customer_id ? Number(cur.customer_id) : null,
      eventType: 'task_completed',
      actorType: 'staff',
      actorEmail: user.email,
      summary: `Completed task: ${String(cur.title)}.`,
    });
  }
  return res.json({ updated: true, id, status: nextStatus });
});

// ---- NOTIFICATIONS ----
router.get('/notifications', (req, res) => {
  const user = res.locals.user!;
  const items = db
    .prepare('SELECT id, event_type, title, body, entity_type, entity_id, is_read, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40')
    .all(user.id);
  const unread = (db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0').get(user.id) as { c: number }).c;
  return res.json({ unread, items });
});

router.patch('/notifications/:id/read', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const user = res.locals.user!;
  db.prepare('UPDATE notifications SET is_read = 1, read_at = ? WHERE id = ? AND user_id = ?').run(new Date().toISOString(), id, user.id);
  return res.json({ updated: true });
});

router.post('/notifications/read-all', (_req, res) => {
  const user = res.locals.user!;
  db.prepare('UPDATE notifications SET is_read = 1, read_at = ? WHERE user_id = ? AND is_read = 0').run(new Date().toISOString(), user.id);
  return res.json({ updated: true });
});

// ---- CONVERSATIONS / UNIFIED INBOX / MESSAGES ----
router.get('/conversations', requirePermission('messages:read'), (req, res) => {
  const channel = String(req.query.channel || '').trim();
  const unreadOnly = req.query.unread === 'true';
  const rows = db
    .prepare(
      `SELECT e.reference_number, e.full_name, e.email, e.phone, e.destination, e.status, e.assigned_to_user_id,
              u.full_name AS assigned_to_name,
              (SELECT COUNT(*) FROM messages m WHERE m.enquiry_ref = e.reference_number) AS message_count,
              (SELECT COUNT(*) FROM messages m WHERE m.enquiry_ref = e.reference_number AND m.is_unread = 1) AS unread_count,
              (SELECT m.channel FROM messages m WHERE m.enquiry_ref = e.reference_number ORDER BY m.created_at DESC LIMIT 1) AS last_channel,
              (SELECT m.status FROM messages m WHERE m.enquiry_ref = e.reference_number ORDER BY m.created_at DESC LIMIT 1) AS last_status,
              (SELECT m.body_preview FROM messages m WHERE m.enquiry_ref = e.reference_number ORDER BY m.created_at DESC LIMIT 1) AS last_preview,
              (SELECT m.created_at FROM messages m WHERE m.enquiry_ref = e.reference_number ORDER BY m.created_at DESC LIMIT 1) AS last_message_at
       FROM enquiries e
       LEFT JOIN staff_users u ON u.id = e.assigned_to_user_id
       ORDER BY COALESCE(last_message_at, e.created_at) DESC
       LIMIT 100`,
    )
    .all() as Record<string, unknown>[];

  const filtered = rows
    .filter((r) => (!channel || r.last_channel === channel))
    .filter((r) => (!unreadOnly || Number(r.unread_count) > 0));
  return res.json({ items: filtered, integrations: getIntegrationsStatus() });
});

router.get('/conversations/:ref', requirePermission('messages:read'), (req, res) => {
  const lead = db.prepare('SELECT reference_number, full_name, email, phone, destination, package_id, status, customer_id, contact_preference, whatsapp_opt_in FROM enquiries WHERE reference_number = ?').get(req.params.ref) as Record<string, unknown> | undefined;
  if (!lead) return res.status(404).json({ error: 'Conversation not found.' });
  const messages = db.prepare('SELECT * FROM messages WHERE enquiry_ref = ? ORDER BY created_at ASC LIMIT 200').all(req.params.ref);
  db.prepare('UPDATE messages SET is_unread = 0 WHERE enquiry_ref = ? AND is_unread = 1').run(req.params.ref);
  const customer = lead.customer_id
    ? db.prepare('SELECT id, whatsapp_opt_in, whatsapp_opt_out_at, marketing_email_opt_in, marketing_whatsapp_opt_in, unsubscribed_email_at, email_suppressed_reason FROM customers WHERE id = ?').get(lead.customer_id as number)
    : null;
  return res.json({ lead, customer, messages });
});

router.get('/email-templates', requirePermission('messages:read'), (_req, res) => {
  return res.json({ items: EMAIL_TEMPLATE_CATALOG });
});

router.post('/email-templates/preview', requirePermission('messages:read'), (req, res) => {
  const parsed = z.object({ templateKey: z.string(), vars: z.record(z.string()).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid preview request.' });
  const meta = EMAIL_TEMPLATE_CATALOG.find((t) => t.key === parsed.data.templateKey);
  if (!meta) return res.status(404).json({ error: 'Template not found.' });
  return res.json(renderEmailTemplate(meta.key as EmailTemplateKey, { ...meta.sampleVars, ...(parsed.data.vars || {}) }));
});

router.post('/messages/email', requirePermission('messages:send'), async (req, res) => {
  const parsed = z
    .object({
      enquiryRef: z.string().trim().min(3).max(60),
      templateKey: z.string().trim(),
      notes: z.string().trim().max(1500).optional(),
      purpose: z.enum(['transactional', 'marketing']).default('transactional'),
      idempotencyKey: z.string().trim().min(8).max(120).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid email request.' });
  const meta = EMAIL_TEMPLATE_CATALOG.find((t) => t.key === parsed.data.templateKey);
  if (!meta) return res.status(404).json({ error: 'Unknown email template.' });

  const lead = db.prepare('SELECT reference_number, full_name, email, destination, package_id, travel_date, customer_id FROM enquiries WHERE reference_number = ?').get(parsed.data.enquiryRef) as
    | { reference_number: string; full_name: string; email: string; destination: string; package_id: string; travel_date: string; customer_id: number | null }
    | undefined;
  if (!lead) return res.status(404).json({ error: 'Enquiry not found.' });

  const user = res.locals.user!;
  const out = await dispatchEmail({
    to: lead.email,
    templateKey: meta.key as EmailTemplateKey,
    vars: {
      firstName: lead.full_name.split(/\s+/)[0] || lead.full_name,
      referenceNumber: lead.reference_number,
      destination: lead.destination || 'your trip',
      packageName: lead.package_id || 'Bespoke itinerary',
      travelMonth: lead.travel_date || 'Flexible',
      consultantName: user.fullName,
      notes: parsed.data.notes || '',
    },
    purpose: parsed.data.purpose,
    customerId: lead.customer_id,
    enquiryRef: lead.reference_number,
    sentByUserId: user.id,
    idempotencyKey: parsed.data.idempotencyKey,
  });

  logLeadActivity({
    enquiryRef: lead.reference_number,
    customerId: lead.customer_id,
    eventType: out.ok ? 'email_sent' : out.status === 'skipped_unconfigured' ? 'email_skipped' : out.status === 'suppressed' ? 'email_suppressed' : 'email_failed',
    actorType: 'staff',
    actorEmail: user.email,
    summary: out.ok ? `Email (${meta.key}) submitted via ${out.provider}.` : `Email (${meta.key}) ${out.status}: ${out.errorMessage}`,
  });
  return res.status(out.status === 'failed' ? 502 : 200).json(out);
});

router.post('/messages/whatsapp', requirePermission('messages:send'), async (req, res) => {
  const parsed = z
    .object({
      enquiryRef: z.string().trim().min(3).max(60),
      templateName: z.string().trim().regex(/^[a-z0-9_]+$/).max(100),
      languageCode: z.string().trim().default('en_US'),
      bodyParams: z.array(z.string().trim().max(240)).max(6).default([]),
      purpose: z.enum(['transactional', 'marketing']).default('transactional'),
      idempotencyKey: z.string().trim().min(8).max(120).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid WhatsApp request.' });

  const lead = db.prepare('SELECT reference_number, phone, customer_id FROM enquiries WHERE reference_number = ?').get(parsed.data.enquiryRef) as
    | { reference_number: string; phone: string; customer_id: number | null }
    | undefined;
  if (!lead) return res.status(404).json({ error: 'Enquiry not found.' });

  const user = res.locals.user!;
  const out = await dispatchWhatsAppTemplate({
    toPhone: lead.phone,
    templateName: parsed.data.templateName,
    languageCode: parsed.data.languageCode,
    bodyParams: parsed.data.bodyParams,
    purpose: parsed.data.purpose,
    customerId: lead.customer_id,
    enquiryRef: lead.reference_number,
    sentByUserId: user.id,
    idempotencyKey: parsed.data.idempotencyKey,
  });

  logLeadActivity({
    enquiryRef: lead.reference_number,
    customerId: lead.customer_id,
    eventType: out.ok ? 'whatsapp_sent' : out.status === 'skipped_unconfigured' ? 'whatsapp_skipped' : out.status === 'suppressed' ? 'whatsapp_suppressed' : 'whatsapp_failed',
    actorType: 'staff',
    actorEmail: user.email,
    summary: out.ok ? `WhatsApp template (${parsed.data.templateName}) submitted.` : `WhatsApp ${out.status}: ${out.errorMessage}`,
  });
  return res.status(out.status === 'failed' ? 502 : 200).json(out);
});

// ---- ASSIGNMENT RULES & AUTOMATION ----
router.get('/assignment-rules', requirePermission('automations:manage'), (_req, res) => {
  const items = db.prepare('SELECT * FROM assignment_rules ORDER BY id ASC').all();
  return res.json({ items });
});

router.patch('/assignment-rules/:id', requirePermission('automations:manage'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const parsed = z
    .object({
      mode: z.enum(['manual', 'round_robin', 'destination', 'style']).optional(),
      enabled: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid assignment rule.' });
  const cur = db.prepare('SELECT * FROM assignment_rules WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Rule not found.' });
  db.prepare('UPDATE assignment_rules SET mode = ?, enabled = ?, updated_at = ? WHERE id = ?').run(
    parsed.data.mode ?? cur.mode,
    parsed.data.enabled !== undefined ? (parsed.data.enabled ? 1 : 0) : cur.enabled,
    new Date().toISOString(),
    id,
  );
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'assignment_rule.updated', 'assignment_rule', id, parsed.data, res.locals.requestId);
  return res.json({ updated: true, id });
});

router.patch('/staff/:id/crm', requirePermission('automations:manage'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const parsed = z
    .object({
      isAvailable: z.boolean().optional(),
      specializations: z.array(z.string().trim().min(2).max(60)).max(20).optional(),
      maxActiveLeads: z.number().int().min(1).max(500).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid staff CRM settings.' });
  const cur = db.prepare('SELECT is_available, specializations_json, max_active_leads FROM staff_users WHERE id = ?').get(id) as
    | { is_available: number; specializations_json: string; max_active_leads: number }
    | undefined;
  if (!cur) return res.status(404).json({ error: 'Staff user not found.' });
  db.prepare('UPDATE staff_users SET is_available = ?, specializations_json = ?, max_active_leads = ?, updated_at = ? WHERE id = ?').run(
    parsed.data.isAvailable !== undefined ? (parsed.data.isAvailable ? 1 : 0) : cur.is_available,
    parsed.data.specializations ? JSON.stringify(parsed.data.specializations) : cur.specializations_json,
    parsed.data.maxActiveLeads ?? cur.max_active_leads,
    new Date().toISOString(),
    id,
  );
  return res.json({ updated: true, id });
});

router.get('/automations', requirePermission('automations:manage'), (_req, res) => {
  const items = db.prepare('SELECT * FROM automation_workflows ORDER BY id ASC').all();
  return res.json({ items });
});

router.patch('/automations/:key', requirePermission('automations:manage'), (req, res) => {
  const parsed = z
    .object({
      enabled: z.boolean().optional(),
      delayMinutes: z.number().int().min(0).max(10080).optional(),
      maxRetries: z.number().int().min(1).max(5).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid workflow configuration.' });
  const cur = db.prepare('SELECT * FROM automation_workflows WHERE key = ?').get(req.params.key) as Record<string, unknown> | undefined;
  if (!cur) return res.status(404).json({ error: 'Workflow not found.' });
  db.prepare('UPDATE automation_workflows SET enabled = ?, delay_minutes = ?, max_retries = ?, updated_at = ? WHERE key = ?').run(
    parsed.data.enabled !== undefined ? (parsed.data.enabled ? 1 : 0) : cur.enabled,
    parsed.data.delayMinutes ?? cur.delay_minutes,
    parsed.data.maxRetries ?? cur.max_retries,
    new Date().toISOString(),
    req.params.key,
  );
  const user = res.locals.user!;
  recordAudit({ id: user.id, email: user.email }, 'automation.updated', 'workflow', req.params.key, parsed.data, res.locals.requestId);
  return res.json({ updated: true, key: req.params.key });
});

router.get('/jobs', requirePermission('automations:manage'), (_req, res) => {
  const items = db.prepare('SELECT id, workflow_key, job_type, status, attempts, max_attempts, next_run_at, last_error, created_at, updated_at FROM background_jobs ORDER BY created_at DESC LIMIT 80').all();
  return res.json({ items });
});

router.post('/jobs/run', requirePermission('automations:manage'), async (_req, res) => {
  const summary = await runDueJobs(20);
  return res.json(summary);
});

router.post('/jobs/:id/retry', requirePermission('automations:manage'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const r = db
    .prepare("UPDATE background_jobs SET status = 'pending', attempts = 0, next_run_at = ?, last_error = '', updated_at = ? WHERE id = ? AND status IN ('failed','cancelled')")
    .run(new Date().toISOString(), new Date().toISOString(), id);
  if (!r.changes) return res.status(404).json({ error: 'Retryable job not found.' });
  return res.json({ queued: true, id });
});

router.post('/jobs/:id/cancel', requirePermission('automations:manage'), (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const r = db
    .prepare("UPDATE background_jobs SET status = 'cancelled', updated_at = ? WHERE id = ? AND status = 'pending'")
    .run(new Date().toISOString(), id);
  if (!r.changes) return res.status(404).json({ error: 'Pending job not found.' });
  return res.json({ cancelled: true, id });
});

// ---- INTEGRATIONS STATUS (zero secrets leaked) ----
router.get('/integrations', requirePermission('integrations:read'), (_req, res) => {
  const webhooks = db
    .prepare('SELECT provider, event_type, signature_valid, created_at FROM webhook_events ORDER BY created_at DESC LIMIT 15')
    .all();
  return res.json({ ...getIntegrationsStatus(), razorpay: getRazorpayPublicStatus(), recentWebhookEvents: webhooks });
});

// ---- REAL CRM ANALYTICS ----
router.get('/analytics', requirePermission('analytics:read'), (req, res) => {
  const from = String(req.query.from || '').trim();
  const to = String(req.query.to || '').trim();
  const source = String(req.query.source || '').trim();
  const status = String(req.query.status || '').trim();
  const assignee = String(req.query.assignee || '').trim();

  const clauses: string[] = [];
  const params: unknown[] = [];
  if (from && /^\d{4}-\d{2}-\d{2}/.test(from)) { clauses.push('created_at >= ?'); params.push(from); }
  if (to && /^\d{4}-\d{2}-\d{2}/.test(to)) { clauses.push('created_at <= ?'); params.push(`${to}T23:59:59Z`); }
  if (source && (LEAD_SOURCES as readonly string[]).includes(source)) { clauses.push('source = ?'); params.push(source); }
  if (status) {
    const norm = normalizeLeadStatus(status);
    if (norm) { clauses.push('status = ?'); params.push(norm); }
  }
  if (/^\d+$/.test(assignee)) { clauses.push('assigned_to_user_id = ?'); params.push(Number(assignee)); }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const totalLeads = (db.prepare(`SELECT COUNT(*) AS c FROM enquiries ${where}`).get(...params) as { c: number }).c;
  const assignedLeads = (db.prepare(`SELECT COUNT(*) AS c FROM enquiries ${where ? `${where} AND` : 'WHERE'} assigned_to_user_id IS NOT NULL`).get(...params) as { c: number }).c;
  const convertedLeads = (db.prepare(`SELECT COUNT(*) AS c FROM enquiries ${where ? `${where} AND` : 'WHERE'} status = 'converted'`).get(...params) as { c: number }).c;

  const parseUtcMs = (ts: string) => {
    const normalized = ts.includes('T') || ts.endsWith('Z') ? ts : `${ts.replace(' ', 'T')}Z`;
    return Date.parse(normalized);
  };
  const responseRows = db
    .prepare(`SELECT created_at, first_response_at FROM enquiries ${where ? `${where} AND` : 'WHERE'} first_response_at IS NOT NULL`)
    .all(...params) as { created_at: string; first_response_at: string }[];
  const avgFirstResponseMinutes = responseRows.length
    ? Math.round(
        responseRows.reduce((sum, r) => sum + Math.max(0, (parseUtcMs(r.first_response_at) - parseUtcMs(r.created_at)) / 60000), 0) /
          responseRows.length,
      )
    : null;

  const byStatus = db.prepare(`SELECT status AS label, COUNT(*) AS count FROM enquiries ${where} GROUP BY status ORDER BY count DESC`).all(...params);
  const bySource = db.prepare(`SELECT source AS label, COUNT(*) AS count FROM enquiries ${where} GROUP BY source ORDER BY count DESC`).all(...params);
  const byDestination = db.prepare(`SELECT COALESCE(NULLIF(destination, ''), 'Unspecified') AS label, COUNT(*) AS count FROM enquiries ${where} GROUP BY label ORDER BY count DESC LIMIT 8`).all(...params);
  const byPackage = db.prepare(`SELECT COALESCE(NULLIF(package_id, ''), 'Custom / None') AS label, COUNT(*) AS count FROM enquiries ${where} GROUP BY label ORDER BY count DESC LIMIT 8`).all(...params);
  const consultantWorkload = db
    .prepare(
      `SELECT u.full_name AS label, COUNT(e.id) AS count
       FROM staff_users u
       LEFT JOIN enquiries e ON e.assigned_to_user_id = u.id AND e.status NOT IN ('converted','lost','closed','archived')
       WHERE u.status = 'active' AND u.role IN ('travel_consultant','admin','super_admin')
       GROUP BY u.id ORDER BY count DESC`,
    )
    .all();

  const nowIso = new Date().toISOString();
  const pendingTasks = (db.prepare("SELECT COUNT(*) AS c FROM crm_tasks WHERE status = 'pending'").get() as { c: number }).c;
  const overdueTasks = (db.prepare("SELECT COUNT(*) AS c FROM crm_tasks WHERE status = 'pending' AND due_at < ?").get(nowIso) as { c: number }).c;
  const msgStats = db
    .prepare('SELECT channel, status, COUNT(*) AS count FROM messages GROUP BY channel, status ORDER BY channel, status')
    .all();

  return res.json({
    summary: {
      totalLeads,
      assignedLeads,
      unassignedLeads: totalLeads - assignedLeads,
      convertedLeads,
      conversionRatePct: totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : null,
      avgFirstResponseMinutes,
      pendingTasks,
      overdueTasks,
    },
    breakdowns: { byStatus, bySource, byDestination, byPackage, consultantWorkload, messages: msgStats },
  });
});

return router;
}

export default createCrmRouter();
