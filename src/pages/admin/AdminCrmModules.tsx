import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Mail, MessageSquare, Plus, Send, X } from 'lucide-react';
import { adminFetch, type AdminUser } from '../../lib/adminApi';
import { useToast } from '../../components/ui';

export const PIPELINE_STAGES = [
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

const PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;
const SOURCES = ['homepage', 'destination_page', 'package_page', 'planner', 'contact_page', 'quick_enquiry', 'manual', 'website'] as const;
const TASK_TYPES = [
  ['contact_customer', 'Contact customer'],
  ['gather_requirements', 'Gather requirements'],
  ['prepare_itinerary', 'Prepare itinerary'],
  ['prepare_quotation', 'Prepare quotation'],
  ['follow_up_quotation', 'Follow up quotation'],
  ['confirm_details', 'Confirm travel details'],
  ['resolve_question', 'Resolve question'],
] as const;

const fmtLabel = (s: string) => s.replaceAll('_', ' ');

interface LeadSummary {
  reference_number: string; type: string; full_name: string; email: string; phone: string;
  destination: string; package_id: string; travel_date: string; adults: number; children: number;
  status: string; priority: string; source: string; assigned_to_user_id: number | null;
  assigned_to_name: string | null; internal_notes: string; created_at: string;
}

interface StaffOption {
  id: number; fullName: string; role: string; activeLeads: number; maxActiveLeads: number; isAvailable: boolean;
}

interface LeadWorkspace {
  lead: LeadSummary & { message: string; budget_min: number | null; budget_max: number | null; contact_preference: string; travel_style: string; whatsapp_opt_in: number };
  customer: {
    id: number; whatsapp_opt_in: number; whatsapp_opt_out_at: string | null;
    marketing_email_opt_in: number; marketing_whatsapp_opt_in: number; email_suppressed_reason: string;
  } | null;
  tasks: { id: number; title: string; due_at: string; status: string; priority: string; task_type: string; assigned_to_name: string | null }[];
  activities: { id: number; event_type: string; actor_type: string; actor_email: string | null; summary: string; created_at: string }[];
  messages: { id: number; channel: string; direction: string; status: string; template_key: string | null; subject: string; body_preview: string; provider: string; error_message: string; created_at: string }[];
}

export function EnquiriesView({ user }: { user: AdminUser }) {
  const canWrite = ['super_admin', 'admin', 'travel_consultant'].includes(user.role);
  const canSend = canWrite;
  const toast = useToast();
  const [items, setItems] = useState<LeadSummary[]>([]);
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [mode, setMode] = useState<'table' | 'kanban'>('table');
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [workspace, setWorkspace] = useState<LeadWorkspace | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  const [emailTpl, setEmailTpl] = useState('travel_information');
  const [emailNote, setEmailNote] = useState('');
  const [addingLead, setAddingLead] = useState(false);
  const [newLead, setNewLead] = useState({ fullName: '', email: '', phone: '', destination: '', travelDate: '', priority: 'normal', message: '', contactPreference: 'Email' });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set('q', q.trim());
      if (statusFilter) qs.set('status', statusFilter);
      if (priorityFilter) qs.set('priority', priorityFilter);
      if (sourceFilter) qs.set('source', sourceFilter);
      if (assigneeFilter) qs.set('assignee', assigneeFilter);
      const [leadsRes, staffRes] = await Promise.all([
        adminFetch<{ items: LeadSummary[] }>(`admin/leads?${qs.toString()}`),
        adminFetch<{ items: StaffOption[] }>('admin/staff/assignable'),
      ]);
      setItems(leadsRes.items);
      setStaff(staffRes.items);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load leads.');
    }
  }, [q, statusFilter, priorityFilter, sourceFilter, assigneeFilter]);

  useEffect(() => { load(); }, [load]);

  async function openLead(ref: string) {
    try {
      const ws = await adminFetch<LeadWorkspace>(`admin/leads/${ref}`);
      setWorkspace(ws);
      setNotesDraft(ws.lead.internal_notes || '');
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load lead workspace.');
    }
  }

  async function updateLead(ref: string, body: Record<string, unknown>, label: string) {
    try {
      await adminFetch(`admin/leads/${ref}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast.notify(label, 'success');
      await load();
      if (workspace?.lead.reference_number === ref) await openLead(ref);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Update failed.');
    }
  }

  async function createLead() {
    try {
      const r = await adminFetch<{ referenceNumber: string }>('admin/leads', { method: 'POST', body: JSON.stringify(newLead) });
      toast.notify(`Created lead ${r.referenceNumber}`, 'success');
      setAddingLead(false);
      setNewLead({ fullName: '', email: '', phone: '', destination: '', travelDate: '', priority: 'normal', message: '', contactPreference: 'Email' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to create lead.');
    }
  }

  async function addQuickTask() {
    if (!workspace || taskTitle.trim().length < 3) return;
    try {
      await adminFetch('admin/tasks', {
        method: 'POST',
        body: JSON.stringify({
          enquiryRef: workspace.lead.reference_number,
          customerId: workspace.customer?.id || null,
          assignedToUserId: workspace.lead.assigned_to_user_id || user.id,
          title: taskTitle.trim(),
          dueAt: new Date(taskDue).toISOString(),
          priority: workspace.lead.priority,
        }),
      });
      setTaskTitle('');
      toast.notify('Follow-up task scheduled', 'success');
      await openLead(workspace.lead.reference_number);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to schedule task.');
    }
  }

  async function sendLeadEmail() {
    if (!workspace) return;
    try {
      const res = await adminFetch<{ status: string; errorMessage?: string }>('admin/messages/email', {
        method: 'POST',
        body: JSON.stringify({
          enquiryRef: workspace.lead.reference_number,
          templateKey: emailTpl,
          notes: emailNote,
          purpose: 'transactional',
        }),
      });
      toast.notify(res.status === 'sent' ? 'Email submitted' : `Email ${fmtLabel(res.status)}`, res.status === 'sent' ? 'success' : 'info');
      setEmailNote('');
      await openLead(workspace.lead.reference_number);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Email request failed.');
    }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head">
        <h2>CRM Lead Pipeline ({items.length})</h2>
        <div className="adm-table-actions">
          {canWrite && (
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => setAddingLead(true)}>
              <Plus size={13} /> New lead
            </button>
          )}
          <button type="button" className={`adm-btn adm-btn-sm ${mode === 'table' ? '' : 'is-ghost'}`} onClick={() => setMode('table')}>Table</button>
          <button type="button" className={`adm-btn adm-btn-sm ${mode === 'kanban' ? '' : 'is-ghost'}`} onClick={() => setMode('kanban')}>Kanban</button>
        </div>
      </div>

      <div className="adm-toolbar">
        <input style={{ minWidth: 260 }} placeholder="Search ref, name, email, destination…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {PIPELINE_STAGES.map((st) => <option key={st} value={st}>{fmtLabel(st)}</option>)}
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} aria-label="Filter by source">
          <option value="">All sources</option>
          {SOURCES.map((s) => <option key={s} value={s}>{fmtLabel(s)}</option>)}
        </select>
        <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} aria-label="Filter by consultant">
          <option value="">All consultants</option>
          <option value="unassigned">Unassigned</option>
          {staff.map((s) => <option key={s.id} value={String(s.id)}>{s.fullName}</option>)}
        </select>
      </div>

      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}

      {mode === 'table' ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Reference</th><th>Traveller</th><th>Destination / Source</th><th>Assignee</th><th>Priority</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {items.length ? items.map((e) => (
                <tr key={e.reference_number}>
                  <td><strong>{e.reference_number}</strong><br /><small style={{ color: '#64716f' }}>{e.created_at.slice(0, 10)}</small></td>
                  <td>{e.full_name}<br /><small style={{ color: '#64716f' }}>{e.email}</small></td>
                  <td>{e.destination || '—'}<br /><small style={{ color: '#785936', textTransform: 'capitalize' }}>{fmtLabel(e.source)}</small></td>
                  <td>{e.assigned_to_name || <span style={{ color: '#785936' }}>Unassigned</span>}</td>
                  <td><span className={`adm-priority is-${e.priority}`}>{e.priority}</span></td>
                  <td>
                    {canWrite ? (
                      <select
                        className="adm-select"
                        style={{ height: 30, fontSize: 12, textTransform: 'capitalize' }}
                        value={e.status}
                        aria-label={`Status for ${e.reference_number}`}
                        onChange={(ev) => updateLead(e.reference_number, { status: ev.target.value }, `${e.reference_number} → ${fmtLabel(ev.target.value)}`)}
                      >
                        {PIPELINE_STAGES.map((st) => <option key={st} value={st}>{fmtLabel(st)}</option>)}
                      </select>
                    ) : <span className={`adm-status is-${e.status}`}>{fmtLabel(e.status)}</span>}
                  </td>
                  <td><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => openLead(e.reference_number)}>Workspace</button></td>
                </tr>
              )) : <tr><td colSpan={7} className="adm-empty">No leads match current filters.</td></tr>}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="adm-kanban adm-kanban-wide">
          {PIPELINE_STAGES.map((col) => {
            const colItems = items.filter((i) => i.status === col);
            return (
              <div
                className="adm-kanban-col"
                key={col}
                onDragOver={(ev) => canWrite && ev.preventDefault()}
                onDrop={(ev) => {
                  if (!canWrite) return;
                  const ref = ev.dataTransfer.getData('text/plain');
                  if (ref) updateLead(ref, { status: col }, `${ref} → ${fmtLabel(col)}`);
                }}
              >
                <div className="adm-kanban-head"><span>{fmtLabel(col)}</span><span>{colItems.length}</span></div>
                {colItems.map((e) => (
                  <div
                    className="adm-kcard"
                    key={e.reference_number}
                    draggable={canWrite}
                    onDragStart={(ev) => ev.dataTransfer.setData('text/plain', e.reference_number)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4 }}>
                      <strong>{e.full_name}</strong>
                      <span className={`adm-priority is-${e.priority}`}>{e.priority}</span>
                    </div>
                    <span>{e.destination || 'Unspecified'}</span>
                    <small style={{ color: '#64716f' }}>{e.reference_number} · {e.assigned_to_name || 'Unassigned'}</small>
                    {canWrite && (
                      <select
                        className="adm-select"
                        value={e.status}
                        aria-label={`Stage for ${e.reference_number}`}
                        onChange={(ev) => updateLead(e.reference_number, { status: ev.target.value }, `${e.reference_number} → ${fmtLabel(ev.target.value)}`)}
                      >
                        {PIPELINE_STAGES.map((st) => <option key={st} value={st}>{fmtLabel(st)}</option>)}
                      </select>
                    )}
                    <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => openLead(e.reference_number)}>Open workspace</button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {addingLead && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Create manual lead">
          <div className="adm-drawer">
            <div className="adm-panel-head">
              <h2>Create manual lead</h2>
              <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setAddingLead(false)} aria-label="Close"><X size={14} /></button>
            </div>
            <div className="adm-form-grid">
              <label className="adm-field">Full name<input className="adm-input" value={newLead.fullName} onChange={(e) => setNewLead({ ...newLead, fullName: e.target.value })} /></label>
              <label className="adm-field">Email<input className="adm-input" type="email" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} /></label>
              <label className="adm-field">Phone<input className="adm-input" value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} placeholder="+91 98200 00000" /></label>
              <label className="adm-field">Destination<input className="adm-input" value={newLead.destination} onChange={(e) => setNewLead({ ...newLead, destination: e.target.value })} /></label>
              <label className="adm-field">Priority
                <select className="adm-select" value={newLead.priority} onChange={(e) => setNewLead({ ...newLead, priority: e.target.value })}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <label className="adm-field">Preferred channel
                <select className="adm-select" value={newLead.contactPreference} onChange={(e) => setNewLead({ ...newLead, contactPreference: e.target.value })}>
                  <option value="Email">Email</option><option value="Phone">Phone</option><option value="WhatsApp">WhatsApp</option>
                </select>
              </label>
              <label className="adm-field full">Notes / requirements<textarea className="adm-textarea" rows={3} value={newLead.message} onChange={(e) => setNewLead({ ...newLead, message: e.target.value })} /></label>
            </div>
            <button type="button" className="adm-btn" onClick={createLead}>Save lead</button>
          </div>
        </div>
      )}

      {workspace && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Lead workspace">
          <div className="adm-drawer adm-drawer-wide">
            <div className="adm-panel-head">
              <div>
                <h2 style={{ margin: 0 }}>{workspace.lead.reference_number} · {workspace.lead.full_name}</h2>
                <small style={{ color: '#64716f' }}>{workspace.lead.email} · {workspace.lead.phone} · Source: {fmtLabel(workspace.lead.source)}</small>
              </div>
              <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setWorkspace(null)} aria-label="Close"><X size={14} /></button>
            </div>

            {canWrite && (
              <div className="adm-form-grid">
                <label className="adm-field">Status
                  <select className="adm-select" value={workspace.lead.status} onChange={(ev) => updateLead(workspace.lead.reference_number, { status: ev.target.value }, 'Status updated')}>
                    {PIPELINE_STAGES.map((st) => <option key={st} value={st}>{fmtLabel(st)}</option>)}
                  </select>
                </label>
                <label className="adm-field">Priority
                  <select className="adm-select" value={workspace.lead.priority} onChange={(ev) => updateLead(workspace.lead.reference_number, { priority: ev.target.value }, 'Priority updated')}>
                    {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </label>
                <label className="adm-field full">Assigned consultant
                  <select
                    className="adm-select"
                    value={workspace.lead.assigned_to_user_id ?? ''}
                    onChange={(ev) => updateLead(workspace.lead.reference_number, { assignedToUserId: ev.target.value ? Number(ev.target.value) : null }, 'Assignment updated')}
                  >
                    <option value="">Unassigned</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.activeLeads}/{s.maxActiveLeads})</option>)}
                  </select>
                </label>
              </div>
            )}

            <div className="adm-subpanel">
              <h3>Trip Context &amp; Consent</h3>
              <p style={{ margin: 0, fontSize: 13 }}>
                <strong>Destination:</strong> {workspace.lead.destination || '—'} · <strong>Package:</strong> {workspace.lead.package_id || 'Custom'}<br />
                <strong>Travel:</strong> {workspace.lead.travel_date || 'Flexible'} · {workspace.lead.adults}A / {workspace.lead.children}C · <strong>Preference:</strong> {workspace.lead.contact_preference}<br />
                <strong>Consent:</strong> WhatsApp {workspace.customer?.whatsapp_opt_in && !workspace.customer?.whatsapp_opt_out_at ? 'Opted in' : 'No opt-in'} · Marketing Email {workspace.customer?.marketing_email_opt_in ? 'Opted in' : 'Not opted in'}
                {workspace.customer?.email_suppressed_reason ? ` · Suppressed (${workspace.customer.email_suppressed_reason})` : ''}
              </p>
              {workspace.lead.message && <p style={{ fontSize: 12, color: '#505b59', whiteSpace: 'pre-wrap', marginBottom: 0 }}>{workspace.lead.message}</p>}
            </div>

            {canWrite && (
              <div className="adm-subpanel">
                <h3>Internal CRM Notes</h3>
                <textarea className="adm-textarea" rows={3} value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} />
                <button type="button" className="adm-btn adm-btn-sm" onClick={() => updateLead(workspace.lead.reference_number, { internalNotes: notesDraft }, 'Notes saved')}>Save notes</button>
              </div>
            )}

            <div className="adm-subpanel">
              <h3>Follow-up Tasks ({workspace.tasks.length})</h3>
              {canWrite && (
                <div className="adm-toolbar" style={{ marginBottom: 8 }}>
                  <input placeholder="New follow-up task…" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} />
                  <input type="datetime-local" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} aria-label="Task due date" />
                  <button type="button" className="adm-btn is-gold adm-btn-sm" onClick={addQuickTask}><Calendar size={12} /> Schedule</button>
                </div>
              )}
              {workspace.tasks.length ? workspace.tasks.map((t) => (
                <div key={t.id} className="adm-timeline-item">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <strong>{t.title}</strong>
                    <span className={`adm-status is-${t.status}`}>{t.status}</span>
                  </div>
                  <small>{t.due_at.slice(0, 16).replace('T', ' ')} · {t.assigned_to_name || 'Unassigned'}</small>
                </div>
              )) : <small style={{ color: '#64716f' }}>No tasks scheduled yet.</small>}
            </div>

            {canSend && (
              <div className="adm-subpanel">
                <h3>Send Approved Email Template</h3>
                <div className="adm-toolbar" style={{ marginBottom: 8 }}>
                  <select value={emailTpl} onChange={(e) => setEmailTpl(e.target.value)} aria-label="Email template">
                    <option value="enquiry_acknowledgement">Enquiry acknowledgement</option>
                    <option value="travel_information">Travel information update</option>
                  </select>
                </div>
                <textarea className="adm-textarea" rows={2} placeholder="Optional note for travel information template…" value={emailNote} onChange={(e) => setEmailNote(e.target.value)} />
                <button type="button" className="adm-btn adm-btn-sm" onClick={sendLeadEmail}><Send size={12} /> Send via configured provider</button>
              </div>
            )}

            <div className="adm-subpanel">
              <h3>Communication History ({workspace.messages.length})</h3>
              {workspace.messages.length ? workspace.messages.map((m) => (
                <div key={m.id} className="adm-timeline-item">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <strong>{m.channel.toUpperCase()} · {m.direction}</strong>
                    <span className="adm-status">{fmtLabel(m.status)}</span>
                  </div>
                  <small>{m.subject || m.body_preview} ({m.provider}){m.error_message ? ` — ${m.error_message}` : ''}</small>
                </div>
              )) : <small style={{ color: '#64716f' }}>No communication events yet.</small>}
            </div>

            <div className="adm-subpanel">
              <h3>Activity Timeline ({workspace.activities.length})</h3>
              {workspace.activities.map((a) => (
                <div key={a.id} className="adm-timeline-item">
                  <strong>{a.summary}</strong>
                  <small>{a.created_at.slice(0, 19).replace('T', ' ')} · {a.actor_type}{a.actor_email ? ` (${a.actor_email})` : ''}</small>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ---- FOLLOW-UP TASKS ----
interface TaskRow {
  id: number; enquiry_ref: string | null; task_type: string; title: string; notes: string;
  priority: string; due_at: string; status: string; assigned_to_name: string | null;
}

export function TasksView({ user }: { user: AdminUser }) {
  const canWrite = ['super_admin', 'admin', 'travel_consultant'].includes(user.role);
  const toast = useToast();
  const [scope, setScope] = useState<'all' | 'mine' | 'today' | 'upcoming' | 'overdue' | 'completed'>('all');
  const [items, setItems] = useState<TaskRow[]>([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    title: '', enquiryRef: '', taskType: 'contact_customer', priority: 'normal',
    dueAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16), notes: '',
  });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await adminFetch<{ items: TaskRow[] }>(`admin/tasks?scope=${scope}`);
      setItems(res.items);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load tasks.');
    }
  }, [scope]);

  useEffect(() => { load(); }, [load]);

  async function createTask() {
    try {
      await adminFetch('admin/tasks', {
        method: 'POST',
        body: JSON.stringify({ ...form, dueAt: new Date(form.dueAt).toISOString(), enquiryRef: form.enquiryRef || null }),
      });
      toast.notify('Task created', 'success');
      setAdding(false);
      setForm({ ...form, title: '', enquiryRef: '', notes: '' });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Create failed.');
    }
  }

  async function setTaskStatus(id: number, status: 'completed' | 'cancelled') {
    await adminFetch(`admin/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast.notify(`Task marked ${status}`, 'success');
    load();
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head">
        <h2>Follow-up Tasks ({items.length})</h2>
        {canWrite && <button type="button" className="adm-btn adm-btn-sm" onClick={() => setAdding(true)}><Plus size={13} /> New task</button>}
      </div>
      <div className="adm-toolbar">
        {(['all', 'mine', 'today', 'upcoming', 'overdue', 'completed'] as const).map((s) => (
          <button key={s} type="button" className={`adm-btn adm-btn-sm ${scope === s ? '' : 'is-ghost'}`} style={{ textTransform: 'capitalize' }} onClick={() => setScope(s)}>
            {s}
          </button>
        ))}
      </div>
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Task</th><th>Lead</th><th>Assignee</th><th>Priority</th><th>Due</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {items.length ? items.map((t) => {
              const isOverdue = t.status === 'pending' && Date.parse(t.due_at) < Date.now();
              return (
                <tr key={t.id}>
                  <td><strong>{t.title}</strong><br /><small style={{ color: '#64716f' }}>{fmtLabel(t.task_type)}</small></td>
                  <td>{t.enquiry_ref || '—'}</td>
                  <td>{t.assigned_to_name || 'Unassigned'}</td>
                  <td><span className={`adm-priority is-${t.priority}`}>{t.priority}</span></td>
                  <td style={{ color: isOverdue ? '#8f2d2d' : undefined, fontWeight: isOverdue ? 700 : 400 }}>{t.due_at.slice(0, 16).replace('T', ' ')}</td>
                  <td><span className={`adm-status is-${t.status}`}>{t.status}</span></td>
                  <td>
                    {canWrite && t.status === 'pending' && (
                      <div className="adm-table-actions">
                        <button type="button" className="adm-btn is-gold adm-btn-sm" onClick={() => setTaskStatus(t.id, 'completed')}><CheckCircle2 size={12} /> Done</button>
                        <button type="button" className="adm-btn is-danger adm-btn-sm" onClick={() => setTaskStatus(t.id, 'cancelled')}>Cancel</button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            }) : <tr><td colSpan={7} className="adm-empty">No tasks in this view.</td></tr>}
          </tbody>
        </table>
      </div>

      {adding && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="New task">
          <div className="adm-drawer">
            <div className="adm-panel-head"><h2>Schedule follow-up task</h2><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setAdding(false)}><X size={14} /></button></div>
            <label className="adm-field">Title<input className="adm-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="adm-field">Linked enquiry reference (optional)<input className="adm-input" value={form.enquiryRef} onChange={(e) => setForm({ ...form, enquiryRef: e.target.value })} placeholder="AJ-270101-XXXXXX" /></label>
            <label className="adm-field">Type
              <select className="adm-select" value={form.taskType} onChange={(e) => setForm({ ...form, taskType: e.target.value })}>
                {TASK_TYPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="adm-field">Due date &amp; time<input className="adm-input" type="datetime-local" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} /></label>
            <label className="adm-field">Notes<textarea className="adm-textarea" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
            <button type="button" className="adm-btn" onClick={createTask}>Create task</button>
          </div>
        </div>
      )}
    </section>
  );
}

// ---- UNIFIED COMMUNICATION INBOX ----
interface ConvItem {
  reference_number: string; full_name: string; destination: string; message_count: number;
  unread_count: number; last_channel: string | null; last_status: string | null; last_preview: string | null;
}

export function InboxView({ user }: { user: AdminUser }) {
  const canSend = ['super_admin', 'admin', 'travel_consultant'].includes(user.role);
  const toast = useToast();
  const [convs, setConvs] = useState<ConvItem[]>([]);
  const [integrations, setIntegrations] = useState<{ email: { status: string }; whatsapp: { status: string; note: string } } | null>(null);
  const [channelFilter, setChannelFilter] = useState('');
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [thread, setThread] = useState<{
    lead: { reference_number: string; full_name: string; email: string; phone: string; destination: string; contact_preference: string };
    customer: { whatsapp_opt_in: number; whatsapp_opt_out_at: string | null; marketing_email_opt_in: number } | null;
    messages: { id: number; channel: string; direction: string; status: string; subject: string; body_preview: string; provider: string; error_message: string; created_at: string }[];
  } | null>(null);
  const [replyText, setReplyText] = useState('');

  const loadList = useCallback(async () => {
    const qs = channelFilter ? `?channel=${channelFilter}` : '';
    const res = await adminFetch<{ items: ConvItem[]; integrations: typeof integrations }>(`admin/conversations${qs}`);
    setConvs(res.items);
    setIntegrations(res.integrations);
  }, [channelFilter]);

  useEffect(() => { loadList(); }, [loadList]);

  async function openThread(ref: string) {
    setSelectedRef(ref);
    const res = await adminFetch<NonNullable<typeof thread>>(`admin/conversations/${ref}`);
    setThread(res);
  }

  async function sendEmailReply() {
    if (!thread) return;
    const out = await adminFetch<{ status: string }>('admin/messages/email', {
      method: 'POST',
      body: JSON.stringify({ enquiryRef: thread.lead.reference_number, templateKey: 'travel_information', notes: replyText, purpose: 'transactional' }),
    });
    toast.notify(out.status === 'sent' ? 'Email submitted' : `Recorded as ${fmtLabel(out.status)}`, 'info');
    setReplyText('');
    await openThread(thread.lead.reference_number);
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {integrations && (integrations.email.status !== 'connected' || integrations.whatsapp.status !== 'connected') && (
        <div className="adm-info-banner">
          <strong>Provider connection status:</strong> Email is <em>{fmtLabel(integrations.email.status)}</em> · WhatsApp Cloud API is <em>{fmtLabel(integrations.whatsapp.status)}</em>. Outbound attempts record honest status (no simulated inbound messages).
        </div>
      )}
      <div className="adm-inbox-grid">
        <div className="adm-panel" style={{ padding: 12 }}>
          <div className="adm-panel-head" style={{ marginBottom: 10 }}>
            <h2>Conversations ({convs.length})</h2>
            <select className="adm-select" style={{ height: 30, fontSize: 12 }} value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)} aria-label="Channel filter">
              <option value="">All</option><option value="email">Email</option><option value="whatsapp">WhatsApp</option>
            </select>
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {convs.length ? convs.map((c) => (
              <button
                key={c.reference_number}
                type="button"
                className={`adm-conv-item ${selectedRef === c.reference_number ? 'is-active' : ''}`}
                onClick={() => openThread(c.reference_number)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <strong>{c.full_name}</strong>
                  {c.unread_count > 0 && <span className="adm-badge">{c.unread_count}</span>}
                </div>
                <small style={{ color: '#64716f' }}>{c.reference_number} · {c.last_channel || 'no messages'} · {c.message_count}</small>
              </button>
            )) : <p className="adm-empty">No conversations yet.</p>}
          </div>
        </div>

        <div className="adm-panel" style={{ display: 'grid', alignContent: 'start', gap: 12 }}>
          {thread ? (
            <>
              <div className="adm-panel-head" style={{ marginBottom: 0 }}>
                <div>
                  <h2 style={{ margin: 0 }}>{thread.lead.full_name}</h2>
                  <small style={{ color: '#64716f' }}>{thread.lead.reference_number} · {thread.lead.destination || 'Bespoke'}</small>
                </div>
              </div>
              <div style={{ display: 'grid', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
                {thread.messages.length ? thread.messages.map((m) => (
                  <div key={m.id} className={`adm-msg ${m.direction === 'inbound' ? 'is-in' : 'is-out'}`}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11, fontWeight: 700 }}>
                      {m.channel === 'email' ? <Mail size={12} /> : <MessageSquare size={12} />}
                      <span>{m.channel.toUpperCase()} · {m.direction}</span>
                      <span className="adm-status">{fmtLabel(m.status)}</span>
                    </div>
                    <p style={{ margin: '6px 0 4px', fontSize: 13 }}>{m.subject ? `${m.subject} — ` : ''}{m.body_preview}</p>
                    <small style={{ color: '#64716f' }}>{m.created_at.slice(0, 19).replace('T', ' ')} · {m.provider}{m.error_message ? ` · ${m.error_message}` : ''}</small>
                  </div>
                )) : <p className="adm-empty">No outbound or inbound messages recorded for this enquiry.</p>}
              </div>
              {canSend && (
                <div style={{ display: 'grid', gap: 8, borderTop: '1px solid #ece7dd', paddingTop: 12 }}>
                  <textarea className="adm-textarea" rows={2} placeholder="Write a transactional email update…" value={replyText} onChange={(e) => setReplyText(e.target.value)} />
                  <button type="button" className="adm-btn adm-btn-sm" style={{ justifySelf: 'start' }} onClick={sendEmailReply}><Send size={12} /> Send email update</button>
                </div>
              )}
            </>
          ) : <div className="adm-empty">Select a conversation to view history.</div>}
        </div>

        <div className="adm-panel" style={{ fontSize: 13 }}>
          <h2 style={{ fontSize: 14, marginTop: 0 }}>Lead Context</h2>
          {thread ? (
            <div style={{ display: 'grid', gap: 6 }}>
              <div><strong>Email:</strong> {thread.lead.email}</div>
              <div><strong>Phone:</strong> {thread.lead.phone}</div>
              <div><strong>Preferred:</strong> {thread.lead.contact_preference}</div>
              <div><strong>WhatsApp opt-in:</strong> {thread.customer?.whatsapp_opt_in && !thread.customer?.whatsapp_opt_out_at ? 'Yes' : 'No / Opted out'}</div>
              <div><strong>Marketing email:</strong> {thread.customer?.marketing_email_opt_in ? 'Opted in' : 'Not opted in'}</div>
            </div>
          ) : <small style={{ color: '#64716f' }}>Context appears when a thread is opened.</small>}
        </div>
      </div>
    </div>
  );
}
