import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2, X } from 'lucide-react';
import { adminFetch, type AdminUser } from '../../lib/adminApi';
import { useToast } from '../../components/ui';

interface OverviewData {
  metrics: Record<string, number | null>;
  charts: {
    enquiriesByStatus: { status: string; count: number }[];
    enquiriesByType: { type: string; count: number }[];
    topDestinations: { label: string; count: number }[];
  };
  recentAudit: { id: number; actor_email: string; action: string; entity_type: string; entity_id: string; created_at: string }[];
}

export function DashboardView() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await adminFetch<OverviewData>('admin/overview'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load overview.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="adm-error">{error}</div>;
  if (!data) return <div className="adm-empty">Loading live metrics…</div>;

  const { metrics, charts, recentAudit } = data;
  const maxStatus = Math.max(1, ...charts.enquiriesByStatus.map((x) => x.count));
  const maxDest = Math.max(1, ...charts.topDestinations.map((x) => x.count));

  return (
    <>
      <div className="adm-kpi-grid">
        <div className="adm-kpi"><small>Destinations</small><strong>{metrics.destinationsPublished}</strong><span>of {metrics.destinationsTotal} total</span></div>
        <div className="adm-kpi"><small>Packages</small><strong>{metrics.packagesPublished}</strong><span>of {metrics.packagesTotal} total</span></div>
        <div className="adm-kpi"><small>Journal articles</small><strong>{metrics.journalTotal}</strong><span>CMS managed</span></div>
        {metrics.enquiriesTotal !== null && (
          <div className="adm-kpi"><small>Enquiries</small><strong>{metrics.enquiriesTotal}</strong><span>{metrics.enquiriesNew} new</span></div>
        )}
        {metrics.customersTotal !== null && (
          <div className="adm-kpi"><small>Customers</small><strong>{metrics.customersTotal}</strong><span>Active CRM records</span></div>
        )}
        {metrics.newsletterSubscribers !== null && (
          <div className="adm-kpi"><small>Newsletter</small><strong>{metrics.newsletterSubscribers}</strong><span>Consented opt-ins</span></div>
        )}
      </div>

      <div className="adm-grid-2">
        <section className="adm-panel">
          <div className="adm-panel-head"><h2>Enquiries by status</h2></div>
          {charts.enquiriesByStatus.length ? (
            <div className="adm-bars">
              {charts.enquiriesByStatus.map((row) => (
                <div className="adm-bar-row" key={row.status}>
                  <span style={{ textTransform: 'capitalize' }}>{row.status}</span>
                  <div className="adm-bar-track"><div className="adm-bar-fill" style={{ width: `${(row.count / maxStatus) * 100}%` }} /></div>
                  <strong>{row.count}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="adm-empty">No enquiries recorded yet.</p>
          )}
        </section>

        <section className="adm-panel">
          <div className="adm-panel-head"><h2>Top requested destinations</h2></div>
          {charts.topDestinations.length ? (
            <div className="adm-bars">
              {charts.topDestinations.map((row) => (
                <div className="adm-bar-row" key={row.label}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.label}</span>
                  <div className="adm-bar-track"><div className="adm-bar-fill is-gold" style={{ width: `${(row.count / maxDest) * 100}%` }} /></div>
                  <strong>{row.count}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="adm-empty">Destination demand will appear once enquiries arrive.</p>
          )}
        </section>
      </div>

      {recentAudit.length > 0 && (
        <section className="adm-panel">
          <div className="adm-panel-head"><h2>Recent activity</h2></div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Action</th><th>Entity</th><th>Actor</th><th>Time</th></tr></thead>
              <tbody>
                {recentAudit.map((row) => (
                  <tr key={row.id}>
                    <td>{row.action}</td>
                    <td>{row.entity_type} · {row.entity_id}</td>
                    <td>{row.actor_email || 'system'}</td>
                    <td>{row.created_at.slice(0, 19).replace('T', ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

// ---- DESTINATIONS CMS ----
interface AdminDest {
  id: string; slug: string; name: string; country: string; region: string; domestic: boolean;
  image: string; tagline: string; intro: string; bestTime: string; duration: string;
  experiences: string[]; tip: string; styles: string[]; coordinates: string; status: 'draft' | 'published' | 'archived';
}

const emptyDest: AdminDest = {
  id: '', slug: '', name: '', country: '', region: 'Europe', domestic: false,
  image: '/images/destinations/italy.jpg', tagline: '', intro: '',
  bestTime: 'May – September', duration: '5–7 days', experiences: ['Local city walk'],
  tip: '', styles: ['Luxury'], coordinates: '', status: 'draft',
};

export function DestinationsView({ user }: { user: AdminUser }) {
  const canWrite = ['super_admin', 'admin', 'content_manager'].includes(user.role);
  const toast = useToast();
  const [items, setItems] = useState<AdminDest[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<AdminDest | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set('q', q.trim());
      if (statusFilter) qs.set('status', statusFilter);
      const res = await adminFetch<{ items: AdminDest[] }>(`admin/destinations?${qs.toString()}`);
      setItems(res.items);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load destinations.');
    }
  }, [q, statusFilter]);

  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!editing) return;
    try {
      if (isNew) {
        await adminFetch('admin/destinations', { method: 'POST', body: JSON.stringify(editing) });
        toast.notify(`Created destination ${editing.name}`, 'success');
      } else {
        await adminFetch(`admin/destinations/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            slug: editing.slug, name: editing.name, country: editing.country, region: editing.region,
            domestic: editing.domestic, image: editing.image, tagline: editing.tagline, intro: editing.intro,
            bestTime: editing.bestTime, duration: editing.duration, experiences: editing.experiences,
            tip: editing.tip, styles: editing.styles, coordinates: editing.coordinates, status: editing.status,
          }),
        });
        toast.notify(`Updated ${editing.name}`, 'success');
      }
      setEditing(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save destination.');
    }
  }

  async function setStatus(id: string, status: AdminDest['status']) {
    try {
      await adminFetch(`admin/destinations/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast.notify(`Destination marked ${status}`, 'success');
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update status.');
    }
  }

  async function archive(id: string) {
    try {
      await adminFetch(`admin/destinations/${id}`, { method: 'DELETE' });
      toast.notify('Destination archived', 'info');
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Archive blocked.');
    }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head">
        <h2>Destinations CMS ({items.length})</h2>
        {canWrite && (
          <button type="button" className="adm-btn" onClick={() => { setEditing({ ...emptyDest }); setIsNew(true); }}>
            <Plus size={14} /> New destination
          </button>
        )}
      </div>
      <div className="adm-toolbar">
        <input placeholder="Search destinations…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Name</th><th>Country / Region</th><th>Best time</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {items.map((d) => (
              <tr key={d.id}>
                <td><strong>{d.name}</strong><br /><small style={{ color: '#64716f' }}>/{d.slug}</small></td>
                <td>{d.country} · {d.region}</td>
                <td>{d.bestTime}</td>
                <td><span className={`adm-status is-${d.status}`}>{d.status}</span></td>
                <td>
                  <div className="adm-table-actions">
                    <a className="adm-btn is-ghost adm-btn-sm" href={`/destinations/${d.slug}`} target="_blank" rel="noreferrer">View</a>
                    {canWrite && (
                      <>
                        <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => { setEditing(d); setIsNew(false); }}>Edit</button>
                        {d.status !== 'published'
                          ? <button type="button" className="adm-btn is-gold adm-btn-sm" onClick={() => setStatus(d.id, 'published')}>Publish</button>
                          : <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setStatus(d.id, 'draft')}>Unpublish</button>}
                        <button type="button" className="adm-btn is-danger adm-btn-sm" onClick={() => archive(d.id)}>Archive</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Destination editor">
          <div className="adm-drawer">
            <div className="adm-panel-head">
              <h2>{isNew ? 'Create destination' : `Edit ${editing.name}`}</h2>
              <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setEditing(null)} aria-label="Close"><X size={14} /></button>
            </div>
            <div className="adm-form-grid">
              {isNew && (
                <label className="adm-field">ID (lowercase slug)
                  <input className="adm-input" value={editing.id} onChange={(e) => setEditing({ ...editing, id: e.target.value, slug: e.target.value })} placeholder="kyoto-japan" />
                </label>
              )}
              <label className="adm-field">Name
                <input className="adm-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              </label>
              <label className="adm-field">Country
                <input className="adm-input" value={editing.country} onChange={(e) => setEditing({ ...editing, country: e.target.value })} />
              </label>
              <label className="adm-field">Region
                <input className="adm-input" value={editing.region} onChange={(e) => setEditing({ ...editing, region: e.target.value })} />
              </label>
              <label className="adm-field">Best time
                <input className="adm-input" value={editing.bestTime} onChange={(e) => setEditing({ ...editing, bestTime: e.target.value })} />
              </label>
              <label className="adm-field">Duration
                <input className="adm-input" value={editing.duration} onChange={(e) => setEditing({ ...editing, duration: e.target.value })} />
              </label>
              <label className="adm-field">Status
                <select className="adm-select" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as AdminDest['status'] })}>
                  <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
                </select>
              </label>
              <label className="adm-field full">Tagline
                <input className="adm-input" value={editing.tagline} onChange={(e) => setEditing({ ...editing, tagline: e.target.value })} />
              </label>
              <label className="adm-field full">Intro copy
                <textarea className="adm-textarea" rows={3} value={editing.intro} onChange={(e) => setEditing({ ...editing, intro: e.target.value })} />
              </label>
              <label className="adm-field full">Image path
                <input className="adm-input" value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })} />
              </label>
            </div>
            <div className="adm-table-actions">
              <button type="button" className="adm-btn" onClick={save}>Save destination</button>
              <button type="button" className="adm-btn is-ghost" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ---- PACKAGES & VISUAL ITINERARY BUILDER ----
interface ItinDay { day: number; title: string; description: string; }
interface AdminPkg {
  id: string; slug: string; title: string; destinationId: string; country: string;
  durationDays: number; durationNights: number; priceFromINR: number; category: string;
  summary: string; hotelCategory: string; mealsIncluded: string; featured: boolean;
  dayWiseItinerary: ItinDay[]; status: 'draft' | 'published' | 'archived';
}

export function PackagesView({ user }: { user: AdminUser }) {
  const canWrite = ['super_admin', 'admin', 'content_manager'].includes(user.role);
  const toast = useToast();
  const [items, setItems] = useState<AdminPkg[]>([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<AdminPkg | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
      const res = await adminFetch<{ items: AdminPkg[] }>(`admin/packages${qs}`);
      setItems(res.items);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load packages.');
    }
  }, [q]);

  useEffect(() => { load(); }, [load]);

  const moveDay = (idx: number, dir: -1 | 1) => {
    if (!editing) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= editing.dayWiseItinerary.length) return;
    const days = [...editing.dayWiseItinerary];
    [days[idx], days[nextIdx]] = [days[nextIdx], days[idx]];
    setEditing({ ...editing, dayWiseItinerary: days.map((d, i) => ({ ...d, day: i + 1 })) });
  };

  const addDay = () => {
    if (!editing) return;
    const days = [...editing.dayWiseItinerary, { day: editing.dayWiseItinerary.length + 1, title: 'New experience day', description: 'Customize this day description.' }];
    setEditing({ ...editing, durationDays: days.length, durationNights: Math.max(0, days.length - 1), dayWiseItinerary: days });
  };

  const duplicateDay = (idx: number) => {
    if (!editing) return;
    const copy = { ...editing.dayWiseItinerary[idx] };
    const days = [...editing.dayWiseItinerary];
    days.splice(idx + 1, 0, copy);
    setEditing({ ...editing, durationDays: days.length, durationNights: Math.max(0, days.length - 1), dayWiseItinerary: days.map((d, i) => ({ ...d, day: i + 1 })) });
  };

  const removeDay = (idx: number) => {
    if (!editing || editing.dayWiseItinerary.length <= 1) return;
    const days = editing.dayWiseItinerary.filter((_, i) => i !== idx).map((d, i) => ({ ...d, day: i + 1 }));
    setEditing({ ...editing, durationDays: days.length, durationNights: Math.max(0, days.length - 1), dayWiseItinerary: days });
  };

  async function savePackage() {
    if (!editing) return;
    try {
      await adminFetch(`admin/packages/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editing.title,
          priceFromINR: Number(editing.priceFromINR),
          durationDays: editing.dayWiseItinerary.length,
          durationNights: Math.max(0, editing.dayWiseItinerary.length - 1),
          summary: editing.summary,
          hotelCategory: editing.hotelCategory,
          mealsIncluded: editing.mealsIncluded,
          featured: editing.featured,
          dayWiseItinerary: editing.dayWiseItinerary.map((d, i) => ({ ...d, day: i + 1 })),
          status: editing.status,
        }),
      });
      toast.notify(`Saved ${editing.title} (${editing.dayWiseItinerary.length} days)`, 'success');
      setEditing(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save package.');
    }
  }

  async function duplicatePkg(id: string) {
    try {
      await adminFetch(`admin/packages/${id}/duplicate`, { method: 'POST' });
      toast.notify('Duplicated into draft copy', 'success');
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Duplicate failed.');
    }
  }

  async function setStatus(id: string, status: AdminPkg['status']) {
    try {
      await adminFetch(`admin/packages/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast.notify(`Package marked ${status}`, 'success');
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Status update failed.');
    }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head"><h2>Packages &amp; Itinerary Builder ({items.length})</h2></div>
      <div className="adm-toolbar">
        <input placeholder="Search packages…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Title</th><th>Duration</th><th>Indicative INR</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.title}</strong><br /><small style={{ color: '#64716f' }}>{p.country} · {p.category}</small></td>
                <td>{p.durationDays}D / {p.durationNights}N</td>
                <td>₹{p.priceFromINR.toLocaleString('en-IN')}</td>
                <td><span className={`adm-status is-${p.status}`}>{p.status}</span></td>
                <td>
                  <div className="adm-table-actions">
                    <a className="adm-btn is-ghost adm-btn-sm" href={`/packages/${p.slug}`} target="_blank" rel="noreferrer">View</a>
                    {canWrite && (
                      <>
                        <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setEditing(p)}>Edit / Itinerary</button>
                        <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => duplicatePkg(p.id)}><Copy size={12} /> Clone</button>
                        {p.status !== 'published'
                          ? <button type="button" className="adm-btn is-gold adm-btn-sm" onClick={() => setStatus(p.id, 'published')}>Publish</button>
                          : <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setStatus(p.id, 'draft')}>Draft</button>}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Package and itinerary editor">
          <div className="adm-drawer">
            <div className="adm-panel-head">
              <h2>Edit {editing.title}</h2>
              <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setEditing(null)} aria-label="Close"><X size={14} /></button>
            </div>
            <div className="adm-form-grid">
              <label className="adm-field full">Title
                <input className="adm-input" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              </label>
              <label className="adm-field">Indicative INR
                <input className="adm-input" type="number" value={editing.priceFromINR} onChange={(e) => setEditing({ ...editing, priceFromINR: Number(e.target.value) })} />
              </label>
              <label className="adm-field">Status
                <select className="adm-select" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as AdminPkg['status'] })}>
                  <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
                </select>
              </label>
              <label className="adm-field full">Summary
                <textarea className="adm-textarea" rows={2} value={editing.summary} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} />
              </label>
            </div>

            <div className="adm-panel-head" style={{ marginTop: 8 }}>
              <h2>Visual Itinerary Builder ({editing.dayWiseItinerary.length} days synced)</h2>
              <button type="button" className="adm-btn is-gold adm-btn-sm" onClick={addDay}><Plus size={12} /> Add day</button>
            </div>

            {editing.dayWiseItinerary.map((d, i) => (
              <div className="adm-itin-day" key={`${i}-${d.day}`}>
                <div className="adm-itin-day-head">
                  <strong>Day {String(i + 1).padStart(2, '0')}</strong>
                  <div className="adm-table-actions">
                    <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => moveDay(i, -1)} disabled={i === 0} aria-label={`Move day ${i + 1} up`}><ArrowUp size={12} /></button>
                    <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => moveDay(i, 1)} disabled={i === editing.dayWiseItinerary.length - 1} aria-label={`Move day ${i + 1} down`}><ArrowDown size={12} /></button>
                    <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => duplicateDay(i)} aria-label={`Duplicate day ${i + 1}`}><Copy size={12} /></button>
                    <button type="button" className="adm-btn is-danger adm-btn-sm" onClick={() => removeDay(i)} disabled={editing.dayWiseItinerary.length <= 1} aria-label={`Remove day ${i + 1}`}><Trash2 size={12} /></button>
                  </div>
                </div>
                <input
                  className="adm-input"
                  value={d.title}
                  onChange={(e) => {
                    const next = [...editing.dayWiseItinerary];
                    next[i] = { ...next[i], title: e.target.value };
                    setEditing({ ...editing, dayWiseItinerary: next });
                  }}
                />
                <textarea
                  className="adm-textarea"
                  rows={2}
                  value={d.description}
                  onChange={(e) => {
                    const next = [...editing.dayWiseItinerary];
                    next[i] = { ...next[i], description: e.target.value };
                    setEditing({ ...editing, dayWiseItinerary: next });
                  }}
                />
              </div>
            ))}

            <div className="adm-table-actions">
              <button type="button" className="adm-btn" onClick={savePackage}>Save package &amp; itinerary</button>
              <button type="button" className="adm-btn is-ghost" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
