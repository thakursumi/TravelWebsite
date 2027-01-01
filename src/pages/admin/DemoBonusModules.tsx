import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Plus, XCircle } from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';

interface ExperienceRow {
  id: string; title: string; category: string; destination_id: string;
  duration: string; price_from_inr: number; summary: string; status: string;
}
interface AccommodationRow {
  id: string; name: string; destination_id: string; tier: string;
  room_style: string; nightly_inr: number; amenities: string; status: string;
}
interface HomepageCms {
  announcement: string; hero_eyebrow: string; hero_headline: string;
  hero_subcopy: string; featured_destination_id: string; show_seasonal_strip: number;
}
interface SeoRow {
  route: string; meta_title: string; meta_description: string;
  robots_directive: string; canonical_note: string;
}
interface QuoteLite {
  id: number; reference_number: string; title: string; currency: string; total_minor: number; status: string;
}
interface BookLite {
  id: number; reference_number: string; destination: string; currency: string;
  total_minor: number; amount_received_minor: number; outstanding_minor: number; payment_status: string; booking_status: string;
}

const fmtINR = (n: number) => `INR ${new Intl.NumberFormat('en-IN').format(n)}`;
const fmtMinor = (m: number, c: string) => `${c} ${new Intl.NumberFormat(c === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(m / 100)}`;

export function DemoExperiencesView() {
  const [items, setItems] = useState<ExperienceRow[]>([]);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ title: '', category: 'Culture', destinationId: 'bali', duration: '3 hours', priceFromINR: '18500', summary: '' });

  const load = useCallback(() => {
    adminFetch<{ items: ExperienceRow[] }>('admin/experiences').then((r) => setItems(r.items)).catch(() => undefined);
  }, []);
  useEffect(load, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    setMsg('');
    try {
      await adminFetch('admin/experiences', { method: 'POST', body: JSON.stringify({ ...form, priceFromINR: Number(form.priceFromINR), status: 'published' }) });
      setForm({ title: '', category: 'Culture', destinationId: 'bali', duration: '3 hours', priceFromINR: '18500', summary: '' });
      setMsg('Demo experience published (isolated session).');
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to save.');
    }
  }

  async function toggleStatus(row: ExperienceRow) {
    const next = row.status === 'published' ? 'draft' : 'published';
    await adminFetch(`admin/experiences/${row.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
    load();
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="adm-panel">
        <div className="adm-panel-head">
          <h2>Travel Experiences (Demo)</h2>
          <Link to="/demo-preview" className="adm-btn is-ghost adm-btn-sm"><ExternalLink size={13} /> Preview Website</Link>
        </div>
        <form onSubmit={add} className="adm-grid-2" style={{ gap: 10 }}>
          <input className="adm-input" required placeholder="Experience title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className="adm-input" required placeholder="Category (e.g. Culinary)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <input className="adm-input" required placeholder="Destination ID (e.g. bali)" value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })} />
          <input className="adm-input" required placeholder="Duration" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
          <input className="adm-input" type="number" min="0" required placeholder="Indicative INR" value={form.priceFromINR} onChange={(e) => setForm({ ...form, priceFromINR: e.target.value })} />
          <input className="adm-input" required placeholder="Short summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          <div>
            <button type="submit" className="adm-btn adm-btn-sm"><Plus size={13} /> Add Demo Experience</button>
          </div>
          {msg && <span role="status" style={{ fontSize: 12, color: '#10272b', alignSelf: 'center' }}>{msg}</span>}
        </form>
      </div>
      <div className="adm-panel adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Title</th><th>Category</th><th>Destination</th><th>Duration</th><th>From</th><th>Status</th><th /></tr></thead>
          <tbody>
            {items.map((x) => (
              <tr key={x.id}>
                <td><strong>{x.title}</strong><br /><small style={{ color: '#505b59' }}>{x.summary}</small></td>
                <td>{x.category}</td>
                <td>{x.destination_id}</td>
                <td>{x.duration}</td>
                <td>{fmtINR(x.price_from_inr)}</td>
                <td><span className={`adm-pill is-${x.status}`}>{x.status}</span></td>
                <td><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => toggleStatus(x)}>{x.status === 'published' ? 'Set Draft' : 'Publish'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DemoAccommodationsView() {
  const [items, setItems] = useState<AccommodationRow[]>([]);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ name: '', destinationId: 'maldives', tier: 'Luxury Reserve', roomStyle: 'Overwater Villa', nightlyINR: '48000', amenities: 'Breakfast, Seaplane transfer' });

  const load = useCallback(() => {
    adminFetch<{ items: AccommodationRow[] }>('admin/accommodations').then((r) => setItems(r.items)).catch(() => undefined);
  }, []);
  useEffect(load, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    setMsg('');
    try {
      await adminFetch('admin/accommodations', { method: 'POST', body: JSON.stringify({ ...form, nightlyINR: Number(form.nightlyINR), status: 'published' }) });
      setForm({ name: '', destinationId: 'maldives', tier: 'Luxury Reserve', roomStyle: 'Overwater Villa', nightlyINR: '48000', amenities: 'Breakfast, Seaplane transfer' });
      setMsg('Demo stay saved (isolated session).');
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to save.');
    }
  }

  async function toggleStatus(row: AccommodationRow) {
    const next = row.status === 'published' ? 'draft' : 'published';
    await adminFetch(`admin/accommodations/${row.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
    load();
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="adm-panel">
        <div className="adm-panel-head"><h2>Accommodations (Demo Stays)</h2><small>Fictional illustrative properties only</small></div>
        <form onSubmit={add} className="adm-grid-2" style={{ gap: 10 }}>
          <input className="adm-input" required placeholder="Property name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="adm-input" required placeholder="Destination ID" value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })} />
          <input className="adm-input" required placeholder="Tier" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })} />
          <input className="adm-input" required placeholder="Room style" value={form.roomStyle} onChange={(e) => setForm({ ...form, roomStyle: e.target.value })} />
          <input className="adm-input" type="number" min="1000" required placeholder="Nightly INR" value={form.nightlyINR} onChange={(e) => setForm({ ...form, nightlyINR: e.target.value })} />
          <input className="adm-input" placeholder="Amenities" value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} />
          <div><button type="submit" className="adm-btn adm-btn-sm"><Plus size={13} /> Add Demo Stay</button></div>
          {msg && <span role="status" style={{ fontSize: 12, color: '#10272b', alignSelf: 'center' }}>{msg}</span>}
        </form>
      </div>
      <div className="adm-panel adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Property</th><th>Destination</th><th>Tier</th><th>Style</th><th>Nightly</th><th>Status</th><th /></tr></thead>
          <tbody>
            {items.map((x) => (
              <tr key={x.id}>
                <td><strong>{x.name}</strong><br /><small style={{ color: '#505b59' }}>{x.amenities}</small></td>
                <td>{x.destination_id}</td>
                <td>{x.tier}</td>
                <td>{x.room_style}</td>
                <td>{fmtINR(x.nightly_inr)}</td>
                <td><span className={`adm-pill is-${x.status}`}>{x.status}</span></td>
                <td><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => toggleStatus(x)}>{x.status === 'published' ? 'Set Draft' : 'Publish'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DemoHomepageCmsView() {
  const [cms, setCms] = useState<HomepageCms | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    adminFetch<{ homepage: HomepageCms }>('admin/homepage-cms').then((r) => setCms(r.homepage)).catch(() => undefined);
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!cms) return;
    setMsg('');
    try {
      await adminFetch('admin/homepage-cms', {
        method: 'PATCH',
        body: JSON.stringify({
          announcement: cms.announcement,
          heroEyebrow: cms.hero_eyebrow,
          heroHeadline: cms.hero_headline,
          heroSubcopy: cms.hero_subcopy,
          featuredDestinationId: cms.featured_destination_id,
          showSeasonalStrip: Boolean(cms.show_seasonal_strip),
        }),
      });
      setMsg('Saved! Open Demo Website Preview to see your live update.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Save failed.');
    }
  }

  if (!cms) return <div className="adm-empty">Loading homepage CMS…</div>;
  return (
    <div className="adm-panel">
      <div className="adm-panel-head">
        <h2>Homepage CMS (Isolated Demo Preview)</h2>
        <Link to="/demo-preview" className="adm-btn adm-btn-sm"><ExternalLink size={13} /> Open Live Preview</Link>
      </div>
      <p style={{ fontSize: 12, color: '#505b59', margin: '0 0 14px' }}>Changes update only your session preview at <code>/demo-preview</code> — the public Aurelia Journeys homepage stays untouched.</p>
      <form onSubmit={save} style={{ display: 'grid', gap: 12, maxWidth: 680 }}>
        <label className="adm-field">Announcement banner<input className="adm-input" value={cms.announcement} onChange={(e) => setCms({ ...cms, announcement: e.target.value })} /></label>
        <label className="adm-field">Hero eyebrow<input className="adm-input" value={cms.hero_eyebrow} onChange={(e) => setCms({ ...cms, hero_eyebrow: e.target.value })} /></label>
        <label className="adm-field">Hero headline<input className="adm-input" value={cms.hero_headline} onChange={(e) => setCms({ ...cms, hero_headline: e.target.value })} /></label>
        <label className="adm-field">Hero subcopy<textarea className="adm-textarea" rows={3} value={cms.hero_subcopy} onChange={(e) => setCms({ ...cms, hero_subcopy: e.target.value })} /></label>
        <label className="adm-field">Featured destination slug<input className="adm-input" value={cms.featured_destination_id} onChange={(e) => setCms({ ...cms, featured_destination_id: e.target.value })} /></label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input type="checkbox" checked={Boolean(cms.show_seasonal_strip)} onChange={(e) => setCms({ ...cms, show_seasonal_strip: e.target.checked ? 1 : 0 })} />
          Show seasonal strip inside preview
        </label>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button type="submit" className="adm-btn">Save Homepage CMS</button>
          {msg && <span role="status" style={{ fontSize: 12, color: '#10272b' }}>{msg}</span>}
        </div>
      </form>
    </div>
  );
}

export function DemoSeoView() {
  const [items, setItems] = useState<SeoRow[]>([]);
  const [editing, setEditing] = useState<SeoRow | null>(null);
  const [msg, setMsg] = useState('');

  const load = useCallback(() => {
    adminFetch<{ items: SeoRow[] }>('admin/seo-meta').then((r) => setItems(r.items)).catch(() => undefined);
  }, []);
  useEffect(load, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await adminFetch('admin/seo-meta', {
      method: 'PATCH',
      body: JSON.stringify({
        route: editing.route,
        metaTitle: editing.meta_title,
        metaDescription: editing.meta_description,
        robotsDirective: editing.robots_directive,
        canonicalNote: editing.canonical_note,
      }),
    });
    setMsg(`Updated SEO metadata for ${editing.route} (demo session only).`);
    setEditing(null);
    load();
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {editing && (
        <div className="adm-panel">
          <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Edit SEO: <code>{editing.route}</code></h3>
          <form onSubmit={save} style={{ display: 'grid', gap: 10 }}>
            <label className="adm-field">Meta Title<input className="adm-input" value={editing.meta_title} onChange={(e) => setEditing({ ...editing, meta_title: e.target.value })} /></label>
            <label className="adm-field">Meta Description<textarea className="adm-textarea" rows={2} value={editing.meta_description} onChange={(e) => setEditing({ ...editing, meta_description: e.target.value })} /></label>
            <label className="adm-field">Robots Directive
              <select className="adm-select" value={editing.robots_directive} onChange={(e) => setEditing({ ...editing, robots_directive: e.target.value })}>
                <option value="index, follow">index, follow</option>
                <option value="noindex, nofollow">noindex, nofollow</option>
              </select>
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="adm-btn adm-btn-sm">Save SEO Meta</button>
              <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
      {msg && <div className="adm-panel" role="status" style={{ fontSize: 12, color: '#10272b' }}>{msg}</div>}
      <div className="adm-panel adm-table-wrap">
        <div className="adm-panel-head"><h2>SEO Management (Demo Sandbox)</h2><small>Excluded from live sitemap</small></div>
        <table className="adm-table">
          <thead><tr><th>Route</th><th>Title</th><th>Robots</th><th>Canonical Note</th><th /></tr></thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.route}>
                <td><code>{r.route}</code></td>
                <td><strong>{r.meta_title}</strong><br /><small style={{ color: '#505b59' }}>{r.meta_description}</small></td>
                <td><span className={`adm-pill is-${r.robots_directive.includes('noindex') ? 'draft' : 'published'}`}>{r.robots_directive}</span></td>
                <td>{r.canonical_note}</td>
                <td><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setEditing(r)}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DemoSimulatorView() {
  const [quotes, setQuotes] = useState<QuoteLite[]>([]);
  const [bookings, setBookings] = useState<BookLite[]>([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    adminFetch<{ items: QuoteLite[] }>('admin/quotations').then((r) => setQuotes(r.items.filter((q) => q.status !== 'accepted').slice(0, 8))).catch(() => undefined);
    adminFetch<{ items: BookLite[] }>('admin/bookings').then((r) => setBookings(r.items.filter((b) => b.outstanding_minor > 0 && b.booking_status !== 'cancelled').slice(0, 8))).catch(() => undefined);
  }, []);
  useEffect(load, [load]);

  async function acceptQuote(id: number) {
    setMsg(''); setErr('');
    try {
      const r = await adminFetch<{ bookingReference: string }>(`admin/quotations/${id}/simulate-accept`, { method: 'POST' });
      setMsg(`Simulated approval complete — Booking ${r.bookingReference} created (demo only).`);
      load();
    } catch (e) { setErr(e instanceof Error ? e.message : 'Simulation failed.'); }
  }

  async function simPay(id: number, outcome: 'success' | 'failure') {
    setMsg(''); setErr('');
    try {
      const r = await adminFetch<{ message: string }>(`admin/bookings/${id}/simulate-payment`, { method: 'POST', body: JSON.stringify({ outcome }) });
      setMsg(r.message);
      load();
    } catch (e) { setErr(e instanceof Error ? e.message : 'Simulation failed.'); }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="adm-panel" style={{ borderLeft: '4px solid #c8a477' }}>
        <h2 style={{ margin: '0 0 4px' }}>Payment &amp; Approval Simulator (Demo Only)</h2>
        <p style={{ margin: 0, fontSize: 13, color: '#505b59' }}>Zero real money is charged, zero real emails or WhatsApp messages are dispatched, and zero live reservations are created. Outcomes update your isolated session database immediately.</p>
      </div>
      {msg && <div className="adm-panel" role="status" style={{ background: '#eaf4ef', color: '#10272b', fontSize: 13 }}>{msg}</div>}
      {err && <div className="adm-error" role="alert">{err}</div>}
      <div className="adm-panel adm-table-wrap">
        <div className="adm-panel-head"><h3>Simulate Quotation Approval</h3></div>
        <table className="adm-table">
          <thead><tr><th>Ref</th><th>Title</th><th>Total</th><th>Status</th><th /></tr></thead>
          <tbody>
            {quotes.length ? quotes.map((q) => (
              <tr key={q.id}>
                <td><code>{q.reference_number}</code></td>
                <td>{q.title}</td>
                <td>{fmtMinor(q.total_minor, q.currency)}</td>
                <td><span className={`adm-pill is-${q.status}`}>{q.status}</span></td>
                <td><button type="button" className="adm-btn adm-btn-sm" onClick={() => acceptQuote(q.id)}>Simulate Client Accept</button></td>
              </tr>
            )) : <tr><td colSpan={5} style={{ textAlign: 'center', color: '#505b59' }}>All open quotations accepted — create a new quotation to simulate again.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="adm-panel adm-table-wrap">
        <div className="adm-panel-head"><h3>Simulate Payment Success or Failure</h3></div>
        <table className="adm-table">
          <thead><tr><th>Booking</th><th>Destination</th><th>Outstanding</th><th>Payment Status</th><th>Simulate</th></tr></thead>
          <tbody>
            {bookings.length ? bookings.map((b) => (
              <tr key={b.id}>
                <td><code>{b.reference_number}</code></td>
                <td>{b.destination}</td>
                <td>{fmtMinor(b.outstanding_minor, b.currency)}</td>
                <td><span className={`adm-pill is-${b.payment_status}`}>{b.payment_status}</span></td>
                <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="adm-btn adm-btn-sm" onClick={() => simPay(b.id, 'success')}><CheckCircle2 size={13} /> Success</button>
                  <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => simPay(b.id, 'failure')}><XCircle size={13} /> Failure</button>
                </td>
              </tr>
            )) : <tr><td colSpan={5} style={{ textAlign: 'center', color: '#505b59' }}>No outstanding balances in this session.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
