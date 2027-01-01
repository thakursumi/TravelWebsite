import { buildStandaloneDemoSeed, DEMO_EMAIL_TEMPLATES, DEMO_USER, type DemoStore } from './standaloneDemoData';
import { triggerDemoPdfDownload } from './standaloneDemoPdf';

// Strictly isolated localStorage keys — never overlap production cookies or user data.
const STORE_KEY = 'aurelia-standalone-demo-v1';
const SESSION_KEY = 'aurelia-standalone-demo-session-v1';

const fmtMoney = (minor: number, currency = 'INR') =>
  `${currency} ${new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100)}`;

function readStore(): DemoStore {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) throw new Error('missing');
    const parsed = JSON.parse(raw) as DemoStore;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.destinations) || !Array.isArray(parsed.packages)) {
      throw new Error('corrupt');
    }
    return parsed;
  } catch {
    const fresh = buildStandaloneDemoSeed();
    writeStore(fresh);
    return fresh;
  }
}

function writeStore(store: DemoStore) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function pushAudit(store: DemoStore, action: string, entityType: string, entityId: string) {
  store.auditLogs.unshift({
    id: store.nextId++,
    actor_email: DEMO_USER.email,
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata_json: '{"mode":"standalone_demo"}',
    request_id: `local-${Date.now().toString(36)}`,
    created_at: new Date().toISOString(),
  });
}

export function startStandaloneDemoSession() {
  readStore(); // Initializes seed if absent or recovers from corrupted JSON
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ sessionId: `local_${Date.now().toString(36)}`, startedAt: new Date().toISOString(), role: 'super_admin' }),
    );
  } catch {
    // Fallback gracefully
  }
  return { authenticated: true, user: DEMO_USER };
}

export function isStandaloneDemoSessionActive(): boolean {
  try {
    return Boolean(localStorage.getItem(SESSION_KEY));
  } catch {
    return false;
  }
}

export function exitStandaloneDemoSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function resetStandaloneDemoStore() {
  const fresh = buildStandaloneDemoSeed();
  writeStore(fresh);
  return fresh;
}

export function getStandaloneDemoPreview() {
  const s = readStore();
  let sessionId = 'local_sandbox';
  try {
    const sess = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}');
    if (sess.sessionId) sessionId = String(sess.sessionId);
  } catch {
    // Default
  }
  return {
    demo: true,
    sessionId,
    homepage: s.homepage,
    destinations: s.destinations
      .filter((d) => d.status === 'published')
      .map((d) => ({
        id: String(d.id), name: String(d.name), country: String(d.country),
        region: String(d.region), image: String(d.image), tagline: String(d.tagline),
        best_time: String(d.bestTime || ''), duration: String(d.duration || ''),
      })),
    packages: s.packages
      .filter((p) => p.status === 'published')
      .slice(0, 24)
      .map((p) => ({
        id: String(p.id), title: String(p.title), country: String(p.country),
        duration_days: Number(p.durationDays), duration_nights: Number(p.durationNights),
        price_from_inr: Number(p.priceFromINR), hero_image: String(p.heroImage),
        category: String(p.category),
      })),
    experiences: s.experiences.filter((e) => e.status === 'published'),
    accommodations: s.accommodations.filter((a) => a.status === 'published'),
    journal: s.journal.filter((j) => j.status === 'published').slice(0, 8),
  };
}

export function downloadStandaloneDemoPdf(path: string): boolean {
  const s = readStore();
  const qm = path.match(/^admin\/quotations\/(\d+)\/pdf$/);
  if (qm) {
    const q = s.quotations.find((x) => Number(x.id) === Number(qm[1]));
    if (!q) return false;
    const lines = [
      `Reference: ${String(q.reference_number)} (v${String(q.version)})`,
      `Customer: ${String(q.customer_name || 'Guest')}`,
      `Proposal: ${String(q.title)}`,
      `Travel Dates: ${String(q.travel_start_date)} to ${String(q.travel_end_date)}`,
      `Travelers: ${String(q.adults)} Adults, ${String(q.children)} Children`,
      `Status: ${String(q.status)}`,
      `------------------------------------------------------------`,
      `Subtotal: ${fmtMoney(Number(q.subtotal_minor), String(q.currency))}`,
      `Discount: -${fmtMoney(Number(q.discount_minor), String(q.currency))}`,
      `Total (Illustrative): ${fmtMoney(Number(q.total_minor), String(q.currency))}`,
      `Deposit Required: ${fmtMoney(Number(q.deposit_minor), String(q.currency))}`,
      `Balance Remaining: ${fmtMoney(Number(q.balance_minor), String(q.currency))}`,
      `Valid Until: ${String(q.valid_until)}`,
      `Terms: ${String(q.terms || '')}`,
    ];
    triggerDemoPdfDownload(`${String(q.reference_number)}-demo.pdf`, `Quotation ${String(q.reference_number)}`, lines);
    return true;
  }
  const bm = path.match(/^admin\/bookings\/(\d+)\/pdf$/);
  if (bm) {
    const b = s.bookings.find((x) => Number(x.id) === Number(bm[1]));
    if (!b) return false;
    triggerDemoPdfDownload(`${String(b.reference_number)}-demo.pdf`, `Booking ${String(b.reference_number)}`, [
      `Booking Reference: ${String(b.reference_number)}`,
      `Quotation Reference: ${String(b.quotation_ref)}`,
      `Guest: ${String(b.customer_name || 'Traveller')}`,
      `Destination: ${String(b.destination)}`,
      `Status: ${String(b.booking_status)} | Payment: ${String(b.payment_status)}`,
      `Supplier Confirmed: ${b.supplier_confirmed ? 'Yes (Demo)' : 'Pending'}`,
      `Total: ${fmtMoney(Number(b.total_minor), String(b.currency))}`,
      `Received (Simulated): ${fmtMoney(Number(b.amount_received_minor), String(b.currency))}`,
      `Outstanding: ${fmtMoney(Number(b.outstanding_minor), String(b.currency))}`,
    ]);
    return true;
  }
  const pm = path.match(/^admin\/payments\/(\d+)\/receipt\.pdf$/);
  if (pm) {
    const p = s.payments.find((x) => Number(x.id) === Number(pm[1]));
    if (!p) return false;
    triggerDemoPdfDownload(`${String(p.receipt_number || p.reference_number)}-demo.pdf`, `Demo Receipt ${String(p.receipt_number || p.reference_number)}`, [
      `Receipt Number: ${String(p.receipt_number || p.reference_number)}`,
      `Booking Ref: ${String(p.booking_ref)}`,
      `Guest: ${String(p.customer_name || 'Traveller')}`,
      `Provider: demo_simulated (NOT a verified payment)`,
      `Amount Received (Simulated): ${fmtMoney(Number(p.received_minor), String(p.currency))}`,
      `Refunded (Simulated): ${fmtMoney(Number(p.refunded_minor || 0), String(p.currency))}`,
      `Status: ${String(p.status)}`,
    ]);
    return true;
  }
  return false;
}

function groupCount(rows: Record<string, unknown>[], key: string, outKey = 'label') {
  const m = new Map<string, number>();
  for (const r of rows) {
    const k = String(r[key] || 'Unspecified');
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m.entries()].map(([label, count]) => ({ [outKey]: label, count })).sort((a, b) => Number(b.count) - Number(a.count));
}

export async function standaloneDemoFetch<T>(rawPath: string, init?: RequestInit): Promise<T> {
  // Subtle async micro-delay for realistic UI feedback without stalling
  await new Promise((r) => setTimeout(r, 20));
  const method = (init?.method || 'GET').toUpperCase();
  const [pathname, queryStr = ''] = rawPath.replace(/^\//, '').split('?');
  const qs = new URLSearchParams(queryStr);
  const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
  const s = readStore();

  // ---- AUTH & RESET ----
  if (pathname === 'auth/me') {
    if (!isStandaloneDemoSessionActive()) throw new Error('Demo session not started. Click Explore Super Admin Demo.');
    return { user: DEMO_USER, demo: true } as T;
  }
  if (pathname === 'auth/logout') {
    exitStandaloneDemoSession();
    return { loggedOut: true, demo: true } as T;
  }
  if (pathname === 'reset' && method === 'POST') {
    resetStandaloneDemoStore();
    return { reset: true, message: 'Demo workspace restored to original synthetic records.' } as T;
  }

  // ---- OVERVIEW & SEARCH & NOTIFICATIONS ----
  if (pathname === 'admin/overview') {
    return {
      metrics: {
        destinationsTotal: s.destinations.length,
        destinationsPublished: s.destinations.filter((d) => d.status === 'published').length,
        packagesTotal: s.packages.length,
        packagesPublished: s.packages.filter((p) => p.status === 'published').length,
        journalTotal: s.journal.length,
        enquiriesTotal: s.enquiries.length,
        enquiriesNew: s.enquiries.filter((e) => e.status === 'new').length,
        customersTotal: s.customers.length,
        newsletterSubscribers: s.newsletter.filter((n) => n.status === 'subscribed').length,
      },
      charts: {
        enquiriesByStatus: groupCount(s.enquiries, 'status', 'status'),
        enquiriesByType: groupCount(s.enquiries, 'type', 'type'),
        topDestinations: groupCount(s.enquiries, 'destination', 'label').slice(0, 6),
      },
      recentAudit: s.auditLogs.slice(0, 8),
    } as T;
  }
  if (pathname === 'admin/search') {
    const q = (qs.get('q') || '').trim().toLowerCase();
    return {
      destinations: s.destinations.filter((d) => `${d.name} ${d.country}`.toLowerCase().includes(q)).slice(0, 5),
      packages: s.packages.filter((p) => `${p.title} ${p.country}`.toLowerCase().includes(q)).slice(0, 5),
      enquiries: s.enquiries.filter((e) => `${e.reference_number} ${e.full_name} ${e.destination}`.toLowerCase().includes(q)).slice(0, 5),
      customers: s.customers.filter((c) => `${c.full_name} ${c.email}`.toLowerCase().includes(q)).slice(0, 5),
      journal: s.journal.filter((j) => `${j.title} ${j.category}`.toLowerCase().includes(q)).slice(0, 5),
    } as T;
  }
  if (pathname === 'admin/notifications') {
    return { unread: s.notifications.filter((n) => !n.is_read).length, items: s.notifications } as T;
  }
  if (pathname === 'admin/notifications/read-all' && method === 'POST') {
    s.notifications.forEach((n) => { n.is_read = 1; });
    writeStore(s);
    return { updated: true } as T;
  }
  const nRead = pathname.match(/^admin\/notifications\/(\d+)\/read$/);
  if (nRead && method === 'PATCH') {
    const n = s.notifications.find((x) => Number(x.id) === Number(nRead[1]));
    if (n) n.is_read = 1;
    writeStore(s);
    return { updated: true } as T;
  }

  // ---- DESTINATIONS ----
  if (pathname === 'admin/destinations' && method === 'GET') {
    const status = qs.get('status') || '';
    const q = (qs.get('q') || '').toLowerCase();
    const items = s.destinations.filter((d) => (!status || d.status === status) && (!q || `${d.name} ${d.country} ${d.region}`.toLowerCase().includes(q)));
    return { items } as T;
  }
  if (pathname === 'admin/destinations' && method === 'POST') {
    const rec: Record<string, unknown> = { ...body, status: body.status || 'draft', updatedAt: new Date().toISOString() };
    s.destinations.unshift(rec);
    pushAudit(s, 'destination.created', 'destination', String(rec.id));
    writeStore(s);
    return { id: rec.id, slug: rec.slug, status: rec.status } as T;
  }
  const dStat = pathname.match(/^admin\/destinations\/([^/]+)\/status$/);
  if (dStat && method === 'PATCH') {
    const d = s.destinations.find((x) => x.id === dStat[1]);
    if (d) { d.status = body.status; d.updatedAt = new Date().toISOString(); pushAudit(s, 'destination.status_updated', 'destination', dStat[1]); writeStore(s); }
    return { updated: true, id: dStat[1], status: body.status } as T;
  }
  const dOne = pathname.match(/^admin\/destinations\/([^/]+)$/);
  if (dOne) {
    const d = s.destinations.find((x) => x.id === dOne[1]);
    if (method === 'PATCH' && d) {
      Object.assign(d, body, { updatedAt: new Date().toISOString() });
      pushAudit(s, 'destination.updated', 'destination', dOne[1]);
      writeStore(s);
      return { updated: true, id: dOne[1] } as T;
    }
    if (method === 'DELETE' && d) {
      d.status = 'archived';
      pushAudit(s, 'destination.archived', 'destination', dOne[1]);
      writeStore(s);
      return { archived: true, id: dOne[1] } as T;
    }
  }

  // ---- PACKAGES ----
  if (pathname === 'admin/packages' && method === 'GET') {
    const status = qs.get('status') || '';
    const q = (qs.get('q') || '').toLowerCase();
    const items = s.packages.filter((p) => (!status || p.status === status) && (!q || `${p.title} ${p.country} ${p.category}`.toLowerCase().includes(q)));
    return { items } as T;
  }
  if (pathname === 'admin/packages' && method === 'POST') {
    const dest = s.destinations.find((d) => d.id === body.destinationId);
    const rec: Record<string, unknown> = {
      ...body,
      country: dest?.country || 'International',
      region: dest?.region || 'Global',
      type: dest?.domestic ? 'Domestic' : 'International',
      currency: 'INR',
      status: body.status || 'draft',
      updatedAt: new Date().toISOString(),
    };
    s.packages.unshift(rec);
    pushAudit(s, 'package.created', 'package', String(rec.id));
    writeStore(s);
    return { id: rec.id, slug: rec.slug, status: rec.status } as T;
  }
  const pDup = pathname.match(/^admin\/packages\/([^/]+)\/duplicate$/);
  if (pDup && method === 'POST') {
    const orig = s.packages.find((x) => x.id === pDup[1]);
    if (orig) {
      const id = `${String(orig.id)}-copy-${Date.now().toString(36).slice(-4)}`;
      s.packages.unshift({ ...orig, id, slug: id, title: `${String(orig.title)} (Draft Copy)`, status: 'draft', featured: false, updatedAt: new Date().toISOString() });
      pushAudit(s, 'package.duplicated', 'package', id);
      writeStore(s);
      return { id, slug: id, status: 'draft' } as T;
    }
  }
  const pStat = pathname.match(/^admin\/packages\/([^/]+)\/status$/);
  if (pStat && method === 'PATCH') {
    const p = s.packages.find((x) => x.id === pStat[1]);
    if (p) { p.status = body.status; p.updatedAt = new Date().toISOString(); pushAudit(s, 'package.status_updated', 'package', pStat[1]); writeStore(s); }
    return { updated: true } as T;
  }
  const pOne = pathname.match(/^admin\/packages\/([^/]+)$/);
  if (pOne) {
    const p = s.packages.find((x) => x.id === pOne[1]);
    if (method === 'PATCH' && p) {
      Object.assign(p, body, { updatedAt: new Date().toISOString() });
      pushAudit(s, 'package.updated', 'package', pOne[1]);
      writeStore(s);
      return { updated: true, id: pOne[1] } as T;
    }
    if (method === 'DELETE' && p) {
      p.status = 'archived';
      writeStore(s);
      return { archived: true } as T;
    }
  }

  // ---- LEADS / ENQUIRIES / CRM ----
  if (pathname === 'admin/staff/assignable') {
    return {
      items: s.staff.filter((u) => ['travel_consultant', 'admin', 'super_admin'].includes(String(u.role))).map((u) => ({
        id: u.id, fullName: u.full_name, email: u.email, role: u.role, isAvailable: Boolean(u.is_available),
        specializations: u.specializations || [], maxActiveLeads: u.max_active_leads || 25,
        activeLeads: s.enquiries.filter((e) => Number(e.assigned_to_user_id) === Number(u.id) && !['converted', 'lost', 'closed', 'archived'].includes(String(e.status))).length,
      })),
    } as T;
  }
  if (pathname === 'admin/leads' && method === 'GET') {
    const status = qs.get('status') || '';
    const priority = qs.get('priority') || '';
    const source = qs.get('source') || '';
    const assignee = qs.get('assignee') || '';
    const q = (qs.get('q') || '').toLowerCase();
    const limit = Number(qs.get('limit') || 100);
    const items = s.enquiries.filter((e) =>
      (!status || e.status === status) &&
      (!priority || e.priority === priority) &&
      (!source || e.source === source) &&
      (!assignee || (assignee === 'unassigned' ? !e.assigned_to_user_id : Number(e.assigned_to_user_id) === Number(assignee))) &&
      (!q || `${e.reference_number} ${e.full_name} ${e.email} ${e.destination}`.toLowerCase().includes(q)),
    );
    return { total: items.length, limit, offset: 0, items: items.slice(0, limit) } as T;
  }
  if (pathname === 'admin/leads' && method === 'POST') {
    const ref = `AJ-DEMO-${s.nextId++}`;
    const now = new Date().toISOString();
    s.enquiries.unshift({
      reference_number: ref, type: 'contact', ...body, status: 'new', source: 'manual',
      assigned_to_user_id: 1, assigned_to_name: DEMO_USER.fullName, internal_notes: '',
      whatsapp_opt_in: body.contactPreference === 'WhatsApp' ? 1 : 0, created_at: now, updated_at: now, last_activity_at: now,
    });
    s.activities.unshift({ id: s.nextId++, enquiry_ref: ref, event_type: 'enquiry_submitted', actor_type: 'staff', actor_email: DEMO_USER.email, summary: 'Manual demo lead created.', created_at: now });
    pushAudit(s, 'lead.created_manual', 'enquiry', ref);
    writeStore(s);
    return { created: true, referenceNumber: ref } as T;
  }
  const lOne = pathname.match(/^admin\/leads\/([^/]+)$/);
  if (lOne) {
    const lead = s.enquiries.find((e) => e.reference_number === lOne[1]);
    if (!lead) throw new Error('Lead not found.');
    if (method === 'GET') {
      return {
        lead,
        itinerary: null,
        customer: s.customers.find((c) => Number(c.id) === Number(lead.customer_id)) || null,
        tasks: s.tasks.filter((t) => t.enquiry_ref === lOne[1]),
        activities: s.activities.filter((a) => a.enquiry_ref === lOne[1]),
        messages: s.messages.filter((m) => m.enquiry_ref === lOne[1]),
      } as T;
    }
    if (method === 'PATCH') {
      if (body.status) {
        s.activities.unshift({ id: s.nextId++, enquiry_ref: lOne[1], event_type: 'status_changed', actor_type: 'staff', actor_email: DEMO_USER.email, summary: `Status moved from ${String(lead.status)} to ${String(body.status)}.`, created_at: new Date().toISOString() });
        lead.status = body.status;
      }
      if (body.priority) lead.priority = body.priority;
      if (body.internalNotes !== undefined) lead.internal_notes = body.internalNotes;
      if (body.assignedToUserId !== undefined) {
        lead.assigned_to_user_id = body.assignedToUserId;
        lead.assigned_to_name = s.staff.find((u) => Number(u.id) === Number(body.assignedToUserId))?.full_name || null;
      }
      lead.updated_at = new Date().toISOString();
      pushAudit(s, 'lead.updated', 'enquiry', lOne[1]);
      writeStore(s);
      return { updated: true, referenceNumber: lOne[1] } as T;
    }
  }

  // ---- TASKS & CONVERSATIONS & MESSAGES ----
  if (pathname === 'admin/tasks' && method === 'GET') {
    const scope = qs.get('scope') || 'all';
    const nowIso = new Date().toISOString();
    const items = s.tasks.filter((t) => {
      if (scope === 'completed') return t.status === 'completed';
      if (scope === 'overdue') return t.status === 'pending' && String(t.due_at) < nowIso;
      if (scope === 'mine') return t.status === 'pending' && Number(t.assigned_to_user_id) === 1;
      if (scope === 'upcoming') return t.status === 'pending' && String(t.due_at) > nowIso;
      return true;
    });
    return { items } as T;
  }
  if (pathname === 'admin/tasks' && method === 'POST') {
    const id = s.nextId++;
    const assignee = s.staff.find((u) => Number(u.id) === Number(body.assignedToUserId || 1));
    s.tasks.unshift({ id, ...body, assigned_to_user_id: assignee?.id || 1, assigned_to_name: assignee?.full_name || DEMO_USER.fullName, status: 'pending', created_at: new Date().toISOString() });
    writeStore(s);
    return { id } as T;
  }
  const tOne = pathname.match(/^admin\/tasks\/(\d+)$/);
  if (tOne && method === 'PATCH') {
    const t = s.tasks.find((x) => Number(x.id) === Number(tOne[1]));
    if (t) { Object.assign(t, body); writeStore(s); }
    return { updated: true, id: Number(tOne[1]) } as T;
  }
  if (pathname === 'admin/conversations' && method === 'GET') {
    const items = s.enquiries.slice(0, 30).map((e) => {
      const msgs = s.messages.filter((m) => m.enquiry_ref === e.reference_number);
      const last = msgs[msgs.length - 1];
      return {
        reference_number: e.reference_number, full_name: e.full_name, email: e.email, phone: e.phone,
        destination: e.destination, status: e.status, assigned_to_name: e.assigned_to_name,
        message_count: msgs.length, unread_count: msgs.filter((m) => m.is_unread).length,
        last_channel: last?.channel || null, last_status: last?.status || null, last_preview: last?.body_preview || '',
      };
    });
    return { items, integrations: { email: { provider: 'demo_simulated', status: 'connected' }, whatsapp: { provider: 'demo_simulated', status: 'connected' } } } as T;
  }
  const cOne = pathname.match(/^admin\/conversations\/([^/]+)$/);
  if (cOne) {
    const lead = s.enquiries.find((e) => e.reference_number === cOne[1]);
    const msgs = s.messages.filter((m) => m.enquiry_ref === cOne[1]);
    msgs.forEach((m) => { m.is_unread = 0; });
    writeStore(s);
    return { lead, customer: s.customers.find((c) => Number(c.id) === Number(lead?.customer_id)) || null, messages: msgs } as T;
  }
  if (pathname === 'admin/messages/email' || pathname === 'admin/messages/whatsapp') {
    const ch = pathname.endsWith('email') ? 'email' : 'whatsapp';
    const lead = s.enquiries.find((e) => e.reference_number === body.enquiryRef);
    s.messages.push({
      id: s.nextId++, enquiry_ref: body.enquiryRef, channel: ch, direction: 'outbound',
      recipient: ch === 'email' ? lead?.email : lead?.phone, subject: ch === 'email' ? `Simulated: ${String(body.templateKey || 'Note')}` : '',
      body_preview: `Simulated ${ch} dispatch (${String(body.notes || 'no real message sent')}).`,
      provider: 'demo_simulated', status: 'sent', is_unread: 0, created_at: new Date().toISOString(),
    });
    writeStore(s);
    return { ok: true, provider: 'demo_simulated', status: 'sent', errorMessage: 'Simulated in standalone demo — no real message sent.' } as T;
  }

  // ---- CUSTOMERS ----
  if (pathname === 'admin/customers' && method === 'GET') {
    const q = (qs.get('q') || '').toLowerCase();
    const items = s.customers.filter((c) => !q || `${c.full_name} ${c.email} ${c.phone}`.toLowerCase().includes(q));
    return { total: items.length, items } as T;
  }
  if (pathname === 'admin/customers' && method === 'POST') {
    const id = s.nextId++;
    s.customers.unshift({ id, full_name: body.fullName, email: body.email, phone: body.phone, communication_preference: body.communicationPreference || 'Email', notes: body.notes || '', enquiry_contact_opt_in: 1, whatsapp_opt_in: 0, marketing_email_opt_in: 0, marketing_whatsapp_opt_in: 0, status: 'active', created_at: new Date().toISOString() });
    writeStore(s);
    return { id } as T;
  }
  const custOne = pathname.match(/^admin\/customers\/(\d+)$/);
  if (custOne && method === 'PATCH') {
    const c = s.customers.find((x) => Number(x.id) === Number(custOne[1]));
    if (c) {
      if (body.fullName !== undefined) c.full_name = body.fullName;
      if (body.phone !== undefined) c.phone = body.phone;
      if (body.notes !== undefined) c.notes = body.notes;
      if (body.enquiryContactOptIn !== undefined) c.enquiry_contact_opt_in = body.enquiryContactOptIn ? 1 : 0;
      if (body.whatsappOptIn !== undefined) c.whatsapp_opt_in = body.whatsappOptIn ? 1 : 0;
      if (body.marketingEmailOptIn !== undefined) c.marketing_email_opt_in = body.marketingEmailOptIn ? 1 : 0;
      if (body.marketingWhatsappOptIn !== undefined) c.marketing_whatsapp_opt_in = body.marketingWhatsappOptIn ? 1 : 0;
      writeStore(s);
    }
    return { updated: true, id: Number(custOne[1]) } as T;
  }

  // ---- QUOTATIONS / BOOKINGS / PAYMENTS / REFUNDS / REVENUE ----
  if (pathname === 'admin/quotations' && method === 'GET') return { items: s.quotations } as T;
  if (pathname === 'admin/quotations' && method === 'POST') {
    const id = s.nextId++;
    const ref = `QT-DEMO-${id}`;
    const itemsArr = (body.lineItems as Record<string, unknown>[]) || [];
    const subtotalMinor = itemsArr.reduce((sum, li) => sum + Number(li.unitAmountMinor || 0) * Number(li.quantity || 1), 0);
    const discountMinor = Number(body.discountMinor || 0);
    const totalMinor = Math.max(0, subtotalMinor - discountMinor);
    const depositMinor = Math.min(totalMinor, Number(body.depositMinor || totalMinor));
    const lead = s.enquiries.find((e) => e.reference_number === body.enquiryRef);
    s.quotations.unshift({
      id, reference_number: ref, version: 1, enquiry_ref: body.enquiryRef || null,
      customer_name: lead?.full_name || 'Demo Guest', consultant_name: DEMO_USER.fullName,
      title: body.title, destinations_json: JSON.stringify(body.destinations || []),
      travel_start_date: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
      travel_end_date: new Date(Date.now() + 67 * 86400000).toISOString().slice(0, 10),
      adults: body.adults || 2, children: body.children || 0, currency: body.currency || 'INR',
      subtotal_minor: subtotalMinor, discount_minor: discountMinor, total_minor: totalMinor,
      deposit_minor: depositMinor, balance_minor: totalMinor - depositMinor,
      valid_until: body.validUntil || '', terms: body.terms || '', status: 'draft', created_at: new Date().toISOString(),
    });
    pushAudit(s, 'quotation.created', 'quotation', ref);
    writeStore(s);
    return { id, referenceNumber: ref, version: 1 } as T;
  }
  const qPub = pathname.match(/^admin\/quotations\/(\d+)\/publish$/);
  if (qPub && method === 'POST') {
    const q = s.quotations.find((x) => Number(x.id) === Number(qPub[1]));
    if (q) { q.status = 'sent'; writeStore(s); return { published: true, referenceNumber: q.reference_number, portalPath: `/demo-admin/simulator` } as T; }
  }
  const qSim = pathname.match(/^admin\/quotations\/(\d+)\/simulate-accept$/);
  if (qSim && method === 'POST') {
    const q = s.quotations.find((x) => Number(x.id) === Number(qSim[1]));
    if (!q) throw new Error('Quotation not found.');
    q.status = 'accepted';
    const bId = s.nextId++;
    const bRef = `BK-DEMO-${bId}`;
    const dests = (() => { try { return JSON.parse(String(q.destinations_json || '[]')); } catch { return ['Demo']; } })();
    s.bookings.unshift({
      id: bId, reference_number: bRef, customer_name: q.customer_name, quotation_id: q.id,
      quotation_ref: q.reference_number, destination: dests[0] || 'Demo', currency: q.currency,
      total_minor: q.total_minor, amount_received_minor: 0, refunded_minor: 0, outstanding_minor: q.total_minor,
      payment_status: 'unpaid', booking_status: 'awaiting_payment', supplier_confirmed: 0, created_at: new Date().toISOString(),
    });
    pushAudit(s, 'quotation.simulated_accept', 'booking', bRef);
    writeStore(s);
    return { simulated: true, bookingId: bId, bookingReference: bRef } as T;
  }
  if (pathname === 'admin/bookings' && method === 'GET') return { items: s.bookings } as T;
  const bSim = pathname.match(/^admin\/bookings\/(\d+)\/simulate-payment$/);
  if (bSim && method === 'POST') {
    const b = s.bookings.find((x) => Number(x.id) === Number(bSim[1]));
    if (!b) throw new Error('Booking not found.');
    const outcome = body.outcome === 'failure' ? 'failure' : 'success';
    const payId = s.nextId++;
    const payRef = `PAY-DEMO-${payId}`;
    if (outcome === 'failure') {
      s.payments.unshift({ id: payId, reference_number: payRef, booking_id: b.id, booking_ref: b.reference_number, customer_name: b.customer_name, provider: 'demo_simulated', provider_payment_id: `fail_${payId}`, currency: b.currency, received_minor: 0, refunded_minor: 0, status: 'failed', is_verified: 0, receipt_number: null, created_at: new Date().toISOString() });
      writeStore(s);
      return { simulated: true, outcome: 'failure', referenceNumber: payRef, message: 'Simulated payment decline recorded (no real money charged).' } as T;
    }
    const amt = Number(b.outstanding_minor);
    b.amount_received_minor = Number(b.amount_received_minor) + amt;
    b.outstanding_minor = 0;
    b.payment_status = 'paid';
    if (!b.supplier_confirmed) b.booking_status = 'supplier_confirmation_pending';
    const rcpt = `RCPT-DEMO-${payId}`;
    s.payments.unshift({ id: payId, reference_number: payRef, booking_id: b.id, booking_ref: b.reference_number, customer_name: b.customer_name, provider: 'demo_simulated', provider_payment_id: `sim_${payId}`, currency: b.currency, received_minor: amt, refunded_minor: 0, status: 'captured', is_verified: 0, receipt_number: rcpt, created_at: new Date().toISOString() });
    pushAudit(s, 'payment.simulated_success', 'payment', payRef);
    writeStore(s);
    return { simulated: true, outcome: 'success', referenceNumber: payRef, receiptNumber: rcpt, message: 'Simulated payment recorded — NOT a real financial transaction.' } as T;
  }
  const bOne = pathname.match(/^admin\/bookings\/(\d+)$/);
  if (bOne && method === 'PATCH') {
    const b = s.bookings.find((x) => Number(x.id) === Number(bOne[1]));
    if (b) {
      if (body.supplierConfirmed !== undefined) b.supplier_confirmed = body.supplierConfirmed ? 1 : 0;
      if (body.bookingStatus === 'confirmed' && !b.supplier_confirmed) throw new Error('Check Supplier Confirmed before marking booking Confirmed.');
      if (body.bookingStatus) b.booking_status = body.bookingStatus;
      writeStore(s);
    }
    return { updated: true } as T;
  }
  if (pathname === 'admin/payments') {
    return {
      items: s.payments,
      razorpay: { status: 'demo_simulated', mode: 'demo_simulated', note: 'Standalone browser demo — zero live Razorpay calls or charges.' },
    } as T;
  }
  if (pathname === 'admin/refunds' && method === 'POST') {
    const p = s.payments.find((x) => Number(x.id) === Number(body.paymentId));
    if (p) {
      const amt = Number(body.amountMinor || 0);
      p.refunded_minor = Number(p.refunded_minor || 0) + amt;
      p.status = Number(p.refunded_minor) >= Number(p.received_minor) ? 'refunded' : 'partially_refunded';
      const b = s.bookings.find((x) => Number(x.id) === Number(p.booking_id));
      if (b) { b.refunded_minor = Number(b.refunded_minor || 0) + amt; b.payment_status = p.status; }
      pushAudit(s, 'refund.simulated', 'payment', String(p.reference_number));
      writeStore(s);
    }
    return { simulated: true } as T;
  }
  if (pathname === 'admin/revenue/analytics') {
    const quotedMinor = s.quotations.reduce((sum, q) => sum + Number(q.total_minor || 0), 0);
    const activeBooks = s.bookings.filter((b) => b.booking_status !== 'cancelled');
    const collected = activeBooks.reduce((sum, b) => sum + Number(b.amount_received_minor || 0), 0);
    const refunded = activeBooks.reduce((sum, b) => sum + Number(b.refunded_minor || 0), 0);
    const accepted = s.quotations.filter((q) => q.status === 'accepted').length;
    return {
      totals: {
        quotationsTotal: s.quotations.length,
        quotationsAccepted: accepted,
        quotationsPending: s.quotations.filter((q) => q.status === 'sent' || q.status === 'viewed').length,
        bookingsTotal: s.bookings.length,
        bookingsConfirmed: s.bookings.filter((b) => b.booking_status === 'confirmed' && b.supplier_confirmed).length,
        paymentsFailed: s.payments.filter((p) => p.status === 'failed').length,
        acceptanceRatePct: s.quotations.length ? Math.round((accepted / s.quotations.length) * 1000) / 10 : null,
      },
      quotedByCurrency: [{ currency: 'INR', count: s.quotations.length, quoted_minor: quotedMinor }],
      bookedByCurrency: [{
        currency: 'INR', count: activeBooks.length,
        booked_minor: activeBooks.reduce((sum, b) => sum + Number(b.total_minor || 0), 0),
        collected_minor: collected, refunded_minor: refunded, net_minor: collected - refunded,
        outstanding_minor: activeBooks.reduce((sum, b) => sum + Number(b.outstanding_minor || 0), 0),
      }],
    } as T;
  }

  // ---- AUTOMATION & ANALYTICS ----
  if (pathname === 'admin/analytics') {
    const srcFilter = qs.get('source') || '';
    const leads = s.enquiries.filter((e) => !srcFilter || e.source === srcFilter);
    const converted = leads.filter((e) => e.status === 'converted').length;
    return {
      summary: {
        totalLeads: leads.length,
        assignedLeads: leads.filter((e) => e.assigned_to_user_id).length,
        unassignedLeads: leads.filter((e) => !e.assigned_to_user_id).length,
        convertedLeads: converted,
        conversionRatePct: leads.length ? Math.round((converted / leads.length) * 1000) / 10 : null,
        avgFirstResponseMinutes: 42,
        pendingTasks: s.tasks.filter((t) => t.status === 'pending').length,
        overdueTasks: s.tasks.filter((t) => t.status === 'pending' && String(t.due_at) < new Date().toISOString()).length,
      },
      breakdowns: {
        byStatus: groupCount(leads, 'status'),
        bySource: groupCount(leads, 'source'),
        byDestination: groupCount(leads, 'destination').slice(0, 8),
        byPackage: groupCount(leads, 'package_id').slice(0, 8),
        consultantWorkload: groupCount(leads, 'assigned_to_name'),
        messages: [
          { channel: 'email', status: 'delivered', count: s.messages.filter((m) => m.channel === 'email').length },
          { channel: 'whatsapp', status: 'delivered', count: s.messages.filter((m) => m.channel === 'whatsapp').length },
        ],
      },
    } as T;
  }
  if (pathname === 'admin/automations') return { items: s.automations } as T;
  const wfOne = pathname.match(/^admin\/automations\/([^/]+)$/);
  if (wfOne && method === 'PATCH') {
    const w = s.automations.find((x) => x.key === wfOne[1]);
    if (w) { w.enabled = body.enabled ? 1 : 0; writeStore(s); }
    return { updated: true } as T;
  }
  if (pathname === 'admin/assignment-rules') return { items: s.assignmentRules } as T;
  const ruleOne = pathname.match(/^admin\/assignment-rules\/(\d+)$/);
  if (ruleOne && method === 'PATCH') {
    const r = s.assignmentRules.find((x) => Number(x.id) === Number(ruleOne[1]));
    if (r) { r.mode = body.mode; writeStore(s); }
    return { updated: true } as T;
  }
  if (pathname === 'admin/jobs') return { items: s.jobs } as T;
  if (pathname === 'admin/jobs/run' && method === 'POST') {
    let processed = 0;
    s.jobs.forEach((j) => { if (j.status === 'pending') { j.status = 'completed'; j.attempts = 1; processed++; } });
    writeStore(s);
    return { processed, completed: processed, failed: 0 } as T;
  }
  if (pathname === 'admin/email-templates') return { items: DEMO_EMAIL_TEMPLATES } as T;
  if (pathname === 'admin/email-templates/preview') {
    return { subject: `[DEMO] ${String(body.templateKey || 'Template')} preview`, html: '<div style="font-family:sans-serif;padding:16px"><strong>Aurelia Journeys (Demo Preview)</strong><p>Simulated responsive email preview — no live emails are dispatched in standalone demo mode.</p></div>' } as T;
  }
  if (pathname === 'admin/integrations') {
    return {
      email: { provider: 'demo_simulated', status: 'connected', dryRun: true, senderConfigured: true, senderDomain: 'example.com' },
      whatsapp: { provider: 'demo_simulated', status: 'connected', dryRun: true, apiVersion: 'v21.0' },
      razorpay: { provider: 'razorpay', status: 'demo_simulated', mode: 'demo_simulated', note: 'Simulated locally in standalone demo.' },
      jobProcessor: { status: 'connected', mode: 'browser_simulated', pendingJobs: s.jobs.filter((j) => j.status === 'pending').length, failedJobs: 0 },
    } as T;
  }

  // ---- JOURNAL / MEDIA / NEWSLETTER / SETTINGS / STAFF / AUDIT ----
  if (pathname === 'admin/journal' && method === 'GET') return { items: s.journal } as T;
  const jStat = pathname.match(/^admin\/journal\/([^/]+)\/status$/);
  if (jStat && method === 'PATCH') {
    const j = s.journal.find((x) => x.slug === jStat[1]);
    if (j) { j.status = body.status; writeStore(s); }
    return { updated: true } as T;
  }
  if (pathname === 'admin/media') return { items: s.media } as T;
  if (pathname === 'admin/newsletter') return { items: s.newsletter } as T;
  if (pathname === 'admin/settings') return { items: s.settings } as T;
  const setOne = pathname.match(/^admin\/settings\/([^/]+)$/);
  if (setOne && method === 'PATCH') {
    const row = s.settings.find((x) => x.key === setOne[1]);
    if (row) { row.value = body.value; row.updatedAt = new Date().toISOString(); }
    else s.settings.push({ key: setOne[1], value: body.value, updatedAt: new Date().toISOString() });
    pushAudit(s, 'settings.updated', 'business_setting', setOne[1]);
    writeStore(s);
    return { updated: true } as T;
  }
  if (pathname === 'admin/staff' && method === 'GET') return { items: s.staff } as T;
  if (pathname === 'admin/staff' && method === 'POST') {
    const id = s.nextId++;
    s.staff.push({ id, email: body.email, full_name: body.fullName, role: body.role, status: 'active', created_at: new Date().toISOString() });
    pushAudit(s, 'staff.created', 'staff_user', String(id));
    writeStore(s);
    return { id, email: body.email, role: body.role } as T;
  }
  const stOne = pathname.match(/^admin\/staff\/(\d+)$/);
  if (stOne && method === 'PATCH') {
    const u = s.staff.find((x) => Number(x.id) === Number(stOne[1]));
    if (u) {
      const nextRole = body.role ?? u.role;
      const nextStatus = body.status ?? u.status;
      if (u.role === 'super_admin' && (nextRole !== 'super_admin' || nextStatus !== 'active')) {
        const supers = s.staff.filter((x) => x.role === 'super_admin' && x.status === 'active').length;
        if (supers <= 1) throw new Error('Cannot disable or demote the final active demo super_admin.');
      }
      u.role = nextRole; u.status = nextStatus; writeStore(s);
    }
    return { updated: true } as T;
  }
  if (pathname === 'admin/audit-logs') return { total: s.auditLogs.length, items: s.auditLogs.slice(0, 60) } as T;

  // ---- DEMO BONUS MODULES ----
  if (pathname === 'admin/experiences' && method === 'GET') return { items: s.experiences } as T;
  if (pathname === 'admin/experiences' && method === 'POST') {
    const id = `exp-${Date.now().toString(36)}`;
    s.experiences.unshift({ id, title: body.title, category: body.category, destination_id: body.destinationId, duration: body.duration, price_from_inr: body.priceFromINR, summary: body.summary, image: '/images/experiences/cultural-walk.jpg', status: body.status || 'published' });
    writeStore(s);
    return { id } as T;
  }
  const expStat = pathname.match(/^admin\/experiences\/([^/]+)\/status$/);
  if (expStat && method === 'PATCH') {
    const x = s.experiences.find((r) => r.id === expStat[1]);
    if (x) { x.status = body.status; writeStore(s); }
    return { updated: true } as T;
  }
  if (pathname === 'admin/accommodations' && method === 'GET') return { items: s.accommodations } as T;
  if (pathname === 'admin/accommodations' && method === 'POST') {
    const id = `acc-${Date.now().toString(36)}`;
    s.accommodations.unshift({ id, name: body.name, destination_id: body.destinationId, tier: body.tier, room_style: body.roomStyle, nightly_inr: body.nightlyINR, amenities: body.amenities, status: body.status || 'published' });
    writeStore(s);
    return { id } as T;
  }
  const accStat = pathname.match(/^admin\/accommodations\/([^/]+)\/status$/);
  if (accStat && method === 'PATCH') {
    const x = s.accommodations.find((r) => r.id === accStat[1]);
    if (x) { x.status = body.status; writeStore(s); }
    return { updated: true } as T;
  }
  if (pathname === 'admin/homepage-cms' && method === 'GET') return { homepage: s.homepage } as T;
  if (pathname === 'admin/homepage-cms' && method === 'PATCH') {
    s.homepage = {
      announcement: String(body.announcement ?? s.homepage.announcement),
      hero_eyebrow: String(body.heroEyebrow ?? s.homepage.hero_eyebrow),
      hero_headline: String(body.heroHeadline ?? s.homepage.hero_headline),
      hero_subcopy: String(body.heroSubcopy ?? s.homepage.hero_subcopy),
      featured_destination_id: String(body.featuredDestinationId ?? s.homepage.featured_destination_id),
      show_seasonal_strip: body.showSeasonalStrip ? 1 : 0,
    };
    pushAudit(s, 'homepage_cms.updated', 'homepage', '1');
    writeStore(s);
    return { updated: true } as T;
  }
  if (pathname === 'admin/seo-meta' && method === 'GET') return { items: s.seo } as T;
  if (pathname === 'admin/seo-meta' && method === 'PATCH') {
    const row = s.seo.find((x) => x.route === body.route);
    if (row) Object.assign(row, { meta_title: body.metaTitle, meta_description: body.metaDescription, robots_directive: body.robotsDirective, canonical_note: body.canonicalNote });
    else s.seo.push({ route: body.route, meta_title: body.metaTitle, meta_description: body.metaDescription, robots_directive: body.robotsDirective, canonical_note: body.canonicalNote });
    writeStore(s);
    return { updated: true } as T;
  }

  return { ok: true } as T;
}
