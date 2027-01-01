import { useCallback, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { adminFetch, type AdminUser } from '../../lib/adminApi';
import { useToast } from '../../components/ui';

// ---- CUSTOMERS ----
export function CustomersView({ user }: { user: AdminUser }) {
  const canWrite = ['super_admin', 'admin', 'travel_consultant'].includes(user.role);
  const toast = useToast();
  type CustomerRow = {
    id: number; full_name: string; email: string; phone: string; communication_preference: string;
    notes: string; enquiry_contact_opt_in: number; whatsapp_opt_in: number; whatsapp_opt_out_at: string | null;
    marketing_email_opt_in: number; marketing_whatsapp_opt_in: number; status: string;
  };
  const [items, setItems] = useState<CustomerRow[]>([]);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', communicationPreference: 'Email', notes: '' });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
      const res = await adminFetch<{ items: CustomerRow[] }>(`admin/customers${qs}`);
      setItems(res.items);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load customers.');
    }
  }, [q]);

  useEffect(() => { load(); }, [load]);

  async function addCustomer() {
    try {
      await adminFetch('admin/customers', { method: 'POST', body: JSON.stringify(form) });
      toast.notify('Customer created', 'success');
      setAdding(false);
      setForm({ fullName: '', email: '', phone: '', communicationPreference: 'Email', notes: '' });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to create customer.');
    }
  }

  async function saveCustomer() {
    if (!editing) return;
    try {
      await adminFetch(`admin/customers/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editing.full_name,
          phone: editing.phone,
          communicationPreference: editing.communication_preference,
          notes: editing.notes,
          enquiryContactOptIn: Boolean(editing.enquiry_contact_opt_in),
          whatsappOptIn: Boolean(editing.whatsapp_opt_in),
          marketingEmailOptIn: Boolean(editing.marketing_email_opt_in),
          marketingWhatsappOptIn: Boolean(editing.marketing_whatsapp_opt_in),
        }),
      });
      toast.notify('Customer & consent updated', 'success');
      setEditing(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update customer.');
    }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head">
        <h2>Customers &amp; Consent ({items.length})</h2>
        {canWrite && <button type="button" className="adm-btn" onClick={() => setAdding(true)}><Plus size={14} /> Add customer</button>}
      </div>
      <div className="adm-toolbar">
        <input style={{ minWidth: 240 }} placeholder="Search name, email, phone…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Name</th><th>Contact</th><th>WhatsApp</th><th>Mkt Email</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {items.length ? items.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.full_name}</strong><br /><small style={{ color: '#64716f' }}>{c.communication_preference}</small></td>
                <td>{c.email}<br /><small style={{ color: '#64716f' }}>{c.phone}</small></td>
                <td><span className={`adm-status ${c.whatsapp_opt_in && !c.whatsapp_opt_out_at ? 'is-active' : 'is-archived'}`}>{c.whatsapp_opt_in && !c.whatsapp_opt_out_at ? 'Opted in' : 'No / Out'}</span></td>
                <td><span className={`adm-status ${c.marketing_email_opt_in ? 'is-active' : 'is-archived'}`}>{c.marketing_email_opt_in ? 'Opted in' : 'No'}</span></td>
                <td><span className={`adm-status is-${c.status}`}>{c.status}</span></td>
                <td>{canWrite && <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setEditing(c)}>Edit / Consent</button>}</td>
              </tr>
            )) : <tr><td colSpan={6} className="adm-empty">No customer records created yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {adding && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Add customer">
          <div className="adm-drawer">
            <div className="adm-panel-head"><h2>New customer</h2><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setAdding(false)}><X size={14} /></button></div>
            <label className="adm-field">Full name<input className="adm-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
            <label className="adm-field">Email<input className="adm-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="adm-field">Phone<input className="adm-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label className="adm-field">Notes<textarea className="adm-textarea" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
            <button type="button" className="adm-btn" onClick={addCustomer}>Create record</button>
          </div>
        </div>
      )}
      {editing && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Edit customer and consent">
          <div className="adm-drawer">
            <div className="adm-panel-head"><h2>Edit {editing.full_name}</h2><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setEditing(null)}><X size={14} /></button></div>
            <label className="adm-field">Full name<input className="adm-input" value={editing.full_name} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} /></label>
            <label className="adm-field">Phone<input className="adm-input" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></label>
            <label className="adm-field">Preferred channel
              <select className="adm-select" value={editing.communication_preference} onChange={(e) => setEditing({ ...editing, communication_preference: e.target.value })}>
                <option value="Email">Email</option><option value="Phone">Phone</option><option value="WhatsApp">WhatsApp</option>
              </select>
            </label>
            <div className="adm-subpanel" style={{ display: 'grid', gap: 8, fontSize: 13 }}>
              <h3 style={{ margin: 0 }}>Separate Consent &amp; Opt-out Preferences</h3>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={Boolean(editing.enquiry_contact_opt_in)} onChange={(e) => setEditing({ ...editing, enquiry_contact_opt_in: e.target.checked ? 1 : 0 })} /> Enquiry-related contact permission</label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={Boolean(editing.whatsapp_opt_in) && !editing.whatsapp_opt_out_at} onChange={(e) => setEditing({ ...editing, whatsapp_opt_in: e.target.checked ? 1 : 0, whatsapp_opt_out_at: e.target.checked ? null : new Date().toISOString() })} /> WhatsApp transactional contact permission</label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={Boolean(editing.marketing_email_opt_in)} onChange={(e) => setEditing({ ...editing, marketing_email_opt_in: e.target.checked ? 1 : 0 })} /> Marketing email subscription (explicit opt-in)</label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={Boolean(editing.marketing_whatsapp_opt_in)} onChange={(e) => setEditing({ ...editing, marketing_whatsapp_opt_in: e.target.checked ? 1 : 0 })} /> Promotional WhatsApp permission</label>
            </div>
            <label className="adm-field">Notes<textarea className="adm-textarea" rows={3} value={editing.notes || ''} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></label>
            <button type="button" className="adm-btn" onClick={saveCustomer}>Save customer &amp; preferences</button>
          </div>
        </div>
      )}
    </section>
  );
}

// ---- JOURNAL, MEDIA, NEWSLETTER, SETTINGS, STAFF, AUDIT ----
export function JournalView({ user }: { user: AdminUser }) {
  const canWrite = ['super_admin', 'admin', 'content_manager'].includes(user.role);
  const toast = useToast();
  const [items, setItems] = useState<{ slug: string; title: string; category: string; reading_time: number; status: string }[]>([]);
  const load = useCallback(async () => {
    const res = await adminFetch<{ items: typeof items }>('admin/journal');
    setItems(res.items);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function setStatus(slug: string, status: string) {
    await adminFetch(`admin/journal/${slug}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast.notify(`Article marked ${status}`, 'success');
    load();
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head"><h2>Journal CMS ({items.length})</h2></div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Title</th><th>Category</th><th>Read time</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.slug}>
                <td><strong>{a.title}</strong></td><td>{a.category}</td><td>{a.reading_time} min</td>
                <td><span className={`adm-status is-${a.status}`}>{a.status}</span></td>
                <td>
                  <div className="adm-table-actions">
                    <a className="adm-btn is-ghost adm-btn-sm" href={`/journal/${a.slug}`} target="_blank" rel="noreferrer">View</a>
                    {canWrite && (a.status !== 'published'
                      ? <button type="button" className="adm-btn is-gold adm-btn-sm" onClick={() => setStatus(a.slug, 'published')}>Publish</button>
                      : <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setStatus(a.slug, 'draft')}>Unpublish</button>)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function MediaView() {
  const [items, setItems] = useState<{ id: number; storage_key: string; filename: string; mime_type: string; alt_text: string; is_conceptual: number }[]>([]);
  useEffect(() => {
    adminFetch<{ items: typeof items }>('admin/media').then((r) => setItems(r.items));
  }, []);
  return (
    <section className="adm-panel">
      <div className="adm-panel-head"><h2>Media Library ({items.length})</h2></div>
      <p style={{ fontSize: 12, color: '#505b59', margin: '0 0 14px' }}>
        Direct binary uploads require persistent S3 / Cloudflare R2 / Cloudinary storage (scheduled Phase 13). Showing registered local assets.
      </p>
      <div className="adm-media-grid">
        {items.map((m) => (
          <div className="adm-media-card" key={m.id}>
            <img src={m.storage_key} alt={m.alt_text} loading="lazy" />
            <div><strong>{m.filename}</strong><span style={{ color: '#64716f' }}>{m.mime_type}{m.is_conceptual ? ' · Conceptual' : ''}</span></div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function NewsletterView() {
  const [items, setItems] = useState<{ id: number; email: string; status: string; consent_at: string }[]>([]);
  useEffect(() => { adminFetch<{ items: typeof items }>('admin/newsletter').then((r) => setItems(r.items)); }, []);
  return (
    <section className="adm-panel">
      <div className="adm-panel-head"><h2>Newsletter Subscriptions ({items.length})</h2></div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Email</th><th>Status</th><th>Consent recorded</th></tr></thead>
          <tbody>
            {items.length ? items.map((s) => (
              <tr key={s.id}><td>{s.email}</td><td><span className={`adm-status is-${s.status}`}>{s.status}</span></td><td>{s.consent_at?.slice(0, 19).replace('T', ' ') || '—'}</td></tr>
            )) : <tr><td colSpan={3} className="adm-empty">No subscribers recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SettingsView() {
  const toast = useToast();
  const [items, setItems] = useState<{ key: string; value: unknown; updatedAt: string }[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    adminFetch<{ items: typeof items }>('admin/settings').then((r) => setItems(r.items)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function saveSetting(key: string, raw: string) {
    try {
      const parsed = JSON.parse(raw);
      await adminFetch(`admin/settings/${key}`, { method: 'PATCH', body: JSON.stringify({ value: parsed }) });
      toast.notify(`Updated ${key}`, 'success');
      load();
    } catch {
      setError(`Invalid JSON for ${key}`);
    }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head"><h2>Business &amp; Website Settings</h2></div>
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div style={{ display: 'grid', gap: 14 }}>
        {items.map((item) => (
          <SettingEditor key={item.key} item={item} onSave={saveSetting} />
        ))}
      </div>
    </section>
  );
}

function SettingEditor({ item, onSave }: { item: { key: string; value: unknown }; onSave: (k: string, v: string) => void }) {
  const [val, setVal] = useState(JSON.stringify(item.value));
  return (
    <div style={{ border: '1px solid #ece7dd', padding: 12, borderRadius: 6, display: 'grid', gap: 8 }}>
      <strong style={{ fontSize: 12, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{item.key}</strong>
      <input className="adm-input" value={val} onChange={(e) => setVal(e.target.value)} />
      <div><button type="button" className="adm-btn adm-btn-sm" onClick={() => onSave(item.key, val)}>Save setting</button></div>
    </div>
  );
}

export function StaffView() {
  const toast = useToast();
  const [items, setItems] = useState<{ id: number; email: string; full_name: string; role: string; status: string }[]>([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ email: '', fullName: '', password: '', role: 'travel_consultant' });
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminFetch<{ items: typeof items }>('admin/staff').then((r) => setItems(r.items)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function createStaff() {
    try {
      await adminFetch('admin/staff', { method: 'POST', body: JSON.stringify(form) });
      toast.notify('Staff account provisioned', 'success');
      setAdding(false);
      setForm({ email: '', fullName: '', password: '', role: 'travel_consultant' });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to create staff.');
    }
  }

  async function toggleStatus(id: number, status: string) {
    try {
      await adminFetch(`admin/staff/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast.notify(`Account marked ${status}`, 'success');
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Blocked.');
    }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head">
        <h2>Staff &amp; Role Access ({items.length})</h2>
        <button type="button" className="adm-btn" onClick={() => setAdding(true)}><Plus size={14} /> Add staff</button>
      </div>
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.full_name}</strong></td><td>{u.email}</td><td>{u.role}</td>
                <td><span className={`adm-status is-${u.status}`}>{u.status}</span></td>
                <td>
                  {u.status === 'active'
                    ? <button type="button" className="adm-btn is-danger adm-btn-sm" onClick={() => toggleStatus(u.id, 'disabled')}>Disable</button>
                    : <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => toggleStatus(u.id, 'active')}>Enable</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {adding && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Add staff user">
          <div className="adm-drawer">
            <div className="adm-panel-head"><h2>Provision staff account</h2><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setAdding(false)}><X size={14} /></button></div>
            <label className="adm-field">Full name<input className="adm-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
            <label className="adm-field">Email<input className="adm-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="adm-field">Passphrase (12+ chars)<input className="adm-input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
            <label className="adm-field">Role
              <select className="adm-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="travel_consultant">travel_consultant</option><option value="content_manager">content_manager</option>
                <option value="support_staff">support_staff</option><option value="analyst">analyst</option>
                <option value="admin">admin</option><option value="super_admin">super_admin</option>
              </select>
            </label>
            <button type="button" className="adm-btn" onClick={createStaff}>Create account</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function AuditLogsView() {
  const [items, setItems] = useState<{ id: number; actor_email: string; action: string; entity_type: string; entity_id: string; request_id: string; created_at: string }[]>([]);
  useEffect(() => { adminFetch<{ items: typeof items }>('admin/audit-logs').then((r) => setItems(r.items)); }, []);
  return (
    <section className="adm-panel">
      <div className="adm-panel-head"><h2>Audit Logs ({items.length})</h2></div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Entity</th><th>Request ID</th></tr></thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id}>
                <td>{row.created_at.slice(0, 19).replace('T', ' ')}</td>
                <td>{row.actor_email || 'system'}</td>
                <td><strong>{row.action}</strong></td>
                <td>{row.entity_type} · {row.entity_id}</td>
                <td><small>{row.request_id?.slice(0, 8) || '—'}</small></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
