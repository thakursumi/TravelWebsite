import { useCallback, useEffect, useState } from 'react';
import { Download, ExternalLink, Plus, X } from 'lucide-react';
import { adminApiUrl, adminFetch, isDemoApiMode, type AdminUser } from '../../lib/adminApi';
import { downloadStandaloneDemoPdf } from '../../demo/standaloneDemoProvider';
import { useToast } from '../../components/ui';

const fmt = (minor: number, currency = 'INR') =>
  `${currency} ${new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100)}`;

// ---- QUOTATIONS CMS & BUILDER ----
interface QuotationRow {
  id: number; reference_number: string; version: number; title: string;
  customer_name: string | null; enquiry_ref: string | null; currency: string;
  total_minor: number; deposit_minor: number; status: string; valid_until: string;
}

export function QuotationsView({ user }: { user: AdminUser }) {
  const canWrite = ['super_admin', 'admin', 'travel_consultant'].includes(user.role);
  const toast = useToast();
  const [items, setItems] = useState<QuotationRow[]>([]);
  const [leads, setLeads] = useState<{ reference_number: string; full_name: string; destination: string; package_id: string }[]>([]);
  const [creating, setCreating] = useState(false);
  const [portalLink, setPortalLink] = useState('');
  const [form, setForm] = useState({
    enquiryRef: '', title: '', destination: 'Bali', currency: 'INR',
    adults: 2, children: 0, itemDesc: 'Boutique accommodation & private transfers',
    itemUnitRupees: 85000, discountRupees: 0, taxRatePct: 0, taxLabel: 'Tax',
    depositRupees: 40000, validUntil: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    terms: 'Subject to final supplier availability upon booking confirmation.',
  });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [qRes, lRes] = await Promise.all([
        adminFetch<{ items: QuotationRow[] }>('admin/quotations'),
        adminFetch<{ items: typeof leads }>('admin/leads?limit=50'),
      ]);
      setItems(qRes.items);
      setLeads(lRes.items);
      setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load quotations.'); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createQuote() {
    try {
      const r = await adminFetch<{ referenceNumber: string }>('admin/quotations', {
        method: 'POST',
        body: JSON.stringify({
          enquiryRef: form.enquiryRef || null,
          title: form.title || `${form.destination} Bespoke Proposal`,
          destinations: [form.destination],
          adults: Number(form.adults),
          children: Number(form.children),
          currency: form.currency,
          lineItems: [{
            category: 'accommodation',
            description: form.itemDesc,
            basis: 'fixed_group',
            quantity: 1,
            unitAmountMinor: Math.round(Number(form.itemUnitRupees) * 100),
            included: true,
          }],
          discountMinor: Math.round(Number(form.discountRupees) * 100),
          taxLabel: form.taxRatePct > 0 ? form.taxLabel : '',
          taxRateBps: Math.round(Number(form.taxRatePct) * 100),
          depositMinor: Math.round(Number(form.depositRupees) * 100),
          validUntil: form.validUntil,
          terms: form.terms,
          itinerary: [{ day: 1, title: 'Arrival & welcome', description: `Arrive in ${form.destination} with private airport transfer.` }],
          inclusions: ['Curated stays', 'Private airport transfers'],
          exclusions: ['Airfare unless itemized', 'Personal expenses'],
        }),
      });
      toast.notify(`Created draft quotation ${r.referenceNumber}`, 'success');
      setCreating(false);
      load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Create failed.'); }
  }

  async function publishQuote(id: number) {
    try {
      const r = await adminFetch<{ portalPath: string; referenceNumber: string }>(`admin/quotations/${id}/publish`, { method: 'POST' });
      const full = `${window.location.origin}${r.portalPath}`;
      setPortalLink(full);
      toast.notify(`Published ${r.referenceNumber} — copy secure portal link below`, 'success');
      load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Publish failed.'); }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head">
        <h2>Quotations &amp; Proposals ({items.length})</h2>
        {canWrite && <button type="button" className="adm-btn adm-btn-sm" onClick={() => setCreating(true)}><Plus size={13} /> New quotation</button>}
      </div>
      {portalLink && (
        <div className="adm-info-banner" style={{ marginBottom: 12 }}>
          <strong>One-time secure customer portal link:</strong>{' '}
          <a href={portalLink} target="_blank" rel="noreferrer" style={{ color: '#10272b', textDecoration: 'underline' }}>{portalLink} <ExternalLink size={11} /></a>
          <div style={{ fontSize: 11, marginTop: 2 }}>Save or share now — only the SHA-256 token hash is stored in the database.</div>
        </div>
      )}
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Ref / Ver</th><th>Proposal</th><th>Customer</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {items.length ? items.map((q) => (
              <tr key={q.id}>
                <td><strong>{q.reference_number}</strong><br /><small style={{ color: '#64716f' }}>v{q.version}</small></td>
                <td>{q.title}<br /><small style={{ color: '#64716f' }}>{q.enquiry_ref || 'Standalone'}</small></td>
                <td>{q.customer_name || '—'}</td>
                <td><strong>{fmt(q.total_minor, q.currency)}</strong><br /><small style={{ color: '#64716f' }}>Dep: {fmt(q.deposit_minor, q.currency)}</small></td>
                <td><span className={`adm-status is-${q.status}`}>{q.status.replaceAll('_', ' ')}</span></td>
                <td>
                  <div className="adm-table-actions">
                    {isDemoApiMode() ? (
                      <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => downloadStandaloneDemoPdf(`admin/quotations/${q.id}/pdf`)}><Download size={12} /> PDF</button>
                    ) : (
                      <a className="adm-btn is-ghost adm-btn-sm" href={adminApiUrl(`admin/quotations/${q.id}/pdf`)}><Download size={12} /> PDF</a>
                    )}
                    {canWrite && q.status !== 'accepted' && q.status !== 'cancelled' && (
                      <button type="button" className="adm-btn is-gold adm-btn-sm" onClick={() => publishQuote(q.id)}>Publish link</button>
                    )}
                  </div>
                </td>
              </tr>
            )) : <tr><td colSpan={6} className="adm-empty">No quotations created yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {creating && (
        <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label="Quotation builder">
          <div className="adm-drawer adm-drawer-wide">
            <div className="adm-panel-head"><h2>Quotation Builder</h2><button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => setCreating(false)}><X size={14} /></button></div>
            <div className="adm-form-grid">
              <label className="adm-field full">Source CRM enquiry
                <select className="adm-select" value={form.enquiryRef} onChange={(e) => {
                  const found = leads.find((l) => l.reference_number === e.target.value);
                  setForm({ ...form, enquiryRef: e.target.value, destination: found?.destination || form.destination, title: found ? `${found.destination || 'Bespoke'} Proposal for ${found.full_name}` : form.title });
                }}>
                  <option value="">— Standalone / pick enquiry —</option>
                  {leads.map((l) => <option key={l.reference_number} value={l.reference_number}>{l.reference_number} · {l.full_name} ({l.destination})</option>)}
                </select>
              </label>
              <label className="adm-field full">Proposal title<input className="adm-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label className="adm-field">Destination<input className="adm-input" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></label>
              <label className="adm-field">Currency
                <select className="adm-select" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  {['INR', 'USD', 'EUR', 'GBP', 'AED'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="adm-field full">Primary line item<input className="adm-input" value={form.itemDesc} onChange={(e) => setForm({ ...form, itemDesc: e.target.value })} /></label>
              <label className="adm-field">Group amount (major units)<input className="adm-input" type="number" value={form.itemUnitRupees} onChange={(e) => setForm({ ...form, itemUnitRupees: Number(e.target.value) })} /></label>
              <label className="adm-field">Discount (major units)<input className="adm-input" type="number" value={form.discountRupees} onChange={(e) => setForm({ ...form, discountRupees: Number(e.target.value) })} /></label>
              <label className="adm-field">Tax % (default 0 — no invented GST)<input className="adm-input" type="number" step="0.5" value={form.taxRatePct} onChange={(e) => setForm({ ...form, taxRatePct: Number(e.target.value) })} /></label>
              <label className="adm-field">Deposit amount<input className="adm-input" type="number" value={form.depositRupees} onChange={(e) => setForm({ ...form, depositRupees: Number(e.target.value) })} /></label>
              <label className="adm-field">Valid until<input className="adm-input" type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} /></label>
              <label className="adm-field full">Terms &amp; conditions<textarea className="adm-textarea" rows={2} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} /></label>
            </div>
            <button type="button" className="adm-btn" onClick={createQuote}>Save draft quotation</button>
          </div>
        </div>
      )}
    </section>
  );
}

// ---- BOOKINGS ----
const BOOKING_STATES = ['pending_approval', 'awaiting_payment', 'payment_received', 'under_processing', 'supplier_confirmation_pending', 'confirmed', 'travel_in_progress', 'completed', 'cancellation_requested', 'cancelled'];

export function BookingsView({ user }: { user: AdminUser }) {
  const canWrite = ['super_admin', 'admin', 'travel_consultant'].includes(user.role);
  const toast = useToast();
  const [items, setItems] = useState<{
    id: number; reference_number: string; quotation_ref: string; customer_name: string | null;
    destination: string; currency: string; total_minor: number; amount_received_minor: number;
    outstanding_minor: number; payment_status: string; booking_status: string; supplier_confirmed: number;
  }[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminFetch<{ items: typeof items }>('admin/bookings').then((r) => { setItems(r.items); setError(''); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function updateBooking(id: number, body: Record<string, unknown>) {
    try {
      await adminFetch(`admin/bookings/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast.notify('Booking updated', 'success');
      load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Update blocked.'); }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head"><h2>Bookings ({items.length})</h2></div>
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Reference</th><th>Destination / Guest</th><th>Balances</th><th>Payment</th><th>Supplier</th><th>Status</th><th>PDF</th></tr></thead>
          <tbody>
            {items.length ? items.map((b) => (
              <tr key={b.id}>
                <td><strong>{b.reference_number}</strong><br /><small style={{ color: '#64716f' }}>{b.quotation_ref}</small></td>
                <td>{b.destination}<br /><small style={{ color: '#64716f' }}>{b.customer_name || '—'}</small></td>
                <td>{fmt(b.amount_received_minor, b.currency)} paid<br /><small style={{ color: '#785936' }}>{fmt(b.outstanding_minor, b.currency)} due</small></td>
                <td><span className={`adm-status is-${b.payment_status}`}>{b.payment_status.replaceAll('_', ' ')}</span></td>
                <td>
                  {canWrite ? (
                    <label style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <input type="checkbox" checked={Boolean(b.supplier_confirmed)} onChange={(e) => updateBooking(b.id, { supplierConfirmed: e.target.checked })} /> Confirmed
                    </label>
                  ) : (b.supplier_confirmed ? 'Yes' : 'Pending')}
                </td>
                <td>
                  {canWrite ? (
                    <select className="adm-select" style={{ height: 30, fontSize: 11 }} value={b.booking_status} onChange={(e) => updateBooking(b.id, { bookingStatus: e.target.value })}>
                      {BOOKING_STATES.map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
                    </select>
                  ) : b.booking_status.replaceAll('_', ' ')}
                </td>
                <td>{isDemoApiMode() ? (
                  <button type="button" className="adm-btn is-ghost adm-btn-sm" aria-label={`Download booking ${b.reference_number} PDF`} onClick={() => downloadStandaloneDemoPdf(`admin/bookings/${b.id}/pdf`)}><Download size={12} /></button>
                ) : (
                  <a className="adm-btn is-ghost adm-btn-sm" href={adminApiUrl(`admin/bookings/${b.id}/pdf`)}><Download size={12} /></a>
                )}</td>
              </tr>
            )) : <tr><td colSpan={7} className="adm-empty">No bookings created yet. Bookings appear automatically when customers accept quotations.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---- PAYMENTS & REFUNDS ----
export function PaymentsView({ user }: { user: AdminUser }) {
  const canOffline = ['super_admin', 'admin'].includes(user.role);
  const toast = useToast();
  const [items, setItems] = useState<{
    id: number; reference_number: string; booking_ref: string; customer_name: string | null;
    provider: string; provider_payment_id: string | null; currency: string; received_minor: number;
    refunded_minor: number; status: string; is_verified: number; receipt_number: string | null; created_at: string;
  }[]>([]);
  const [rzp, setRzp] = useState<{ status: string; mode: string; note: string } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminFetch<{ items: typeof items; razorpay: typeof rzp }>('admin/payments').then((r) => { setItems(r.items); setRzp(r.razorpay); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function refundFullRemaining(p: (typeof items)[number]) {
    const rem = p.received_minor - p.refunded_minor;
    if (rem <= 0) return;
    try {
      await adminFetch('admin/refunds', { method: 'POST', body: JSON.stringify({ paymentId: p.id, amountMinor: rem, reason: 'Admin authorized refund' }) });
      toast.notify('Refund processed', 'info');
      load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Refund failed.'); }
  }

  return (
    <section className="adm-panel">
      <div className="adm-panel-head"><h2>Payments &amp; Refunds ({items.length})</h2></div>
      {rzp && (
        <div className="adm-info-banner" style={{ marginBottom: 12 }}>
          <strong>Razorpay status:</strong> {rzp.status.replaceAll('_', ' ')} ({rzp.mode}) — {rzp.note}
        </div>
      )}
      {error && <div className="adm-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Payment / Receipt</th><th>Booking</th><th>Provider</th><th>Received / Refunded</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {items.length ? items.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.receipt_number || p.reference_number}</strong><br /><small style={{ color: '#64716f' }}>{p.provider_payment_id || '—'}</small></td>
                <td>{p.booking_ref}<br /><small style={{ color: '#64716f' }}>{p.customer_name || '—'}</small></td>
                <td>{p.provider}<br /><small>{p.is_verified ? 'Verified' : 'Manual / Pending'}</small></td>
                <td>{fmt(p.received_minor, p.currency)}{p.refunded_minor > 0 ? <><br /><small style={{ color: '#8f2d2d' }}>-{fmt(p.refunded_minor, p.currency)}</small></> : null}</td>
                <td><span className={`adm-status is-${p.status}`}>{p.status.replaceAll('_', ' ')}</span></td>
                <td>
                  <div className="adm-table-actions">
                    {isDemoApiMode() ? (
                      <button type="button" className="adm-btn is-ghost adm-btn-sm" onClick={() => downloadStandaloneDemoPdf(`admin/payments/${p.id}/receipt.pdf`)}><Download size={12} /> Receipt</button>
                    ) : (
                      <a className="adm-btn is-ghost adm-btn-sm" href={adminApiUrl(`admin/payments/${p.id}/receipt.pdf`)}><Download size={12} /> Receipt</a>
                    )}
                    {canOffline && (p.status === 'captured' || p.status === 'partially_refunded') && p.received_minor > p.refunded_minor && (
                      <button type="button" className="adm-btn is-danger adm-btn-sm" onClick={() => refundFullRemaining(p)}>Refund</button>
                    )}
                  </div>
                </td>
              </tr>
            )) : <tr><td colSpan={6} className="adm-empty">No payment records yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---- REVENUE DASHBOARD (strictly separated by currency!) ----
export function RevenueView() {
  const [data, setData] = useState<{
    totals: { quotationsTotal: number; quotationsAccepted: number; quotationsPending: number; bookingsTotal: number; bookingsConfirmed: number; paymentsFailed: number; acceptanceRatePct: number | null };
    quotedByCurrency: { currency: string; count: number; quoted_minor: number }[];
    bookedByCurrency: { currency: string; count: number; booked_minor: number; collected_minor: number; refunded_minor: number; outstanding_minor: number; net_minor: number }[];
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch<NonNullable<typeof data>>('admin/revenue/analytics').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="adm-error">{error}</div>;
  if (!data) return <div className="adm-empty">Loading revenue figures…</div>;

  return (
    <>
      <div className="adm-kpi-grid">
        <div className="adm-kpi"><small>Quotations created</small><strong>{data.totals.quotationsTotal}</strong><span>{data.totals.quotationsPending} awaiting review</span></div>
        <div className="adm-kpi"><small>Acceptance rate</small><strong>{data.totals.acceptanceRatePct !== null ? `${data.totals.acceptanceRatePct}%` : '—'}</strong><span>{data.totals.quotationsAccepted} accepted</span></div>
        <div className="adm-kpi"><small>Bookings created</small><strong>{data.totals.bookingsTotal}</strong><span>{data.totals.bookingsConfirmed} supplier-confirmed</span></div>
      </div>

      <section className="adm-panel" style={{ marginBottom: 18 }}>
        <div className="adm-panel-head"><h2>Quoted vs. Booked vs. Collected (Separated by Currency)</h2></div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Currency</th><th>Booked</th><th>Collected (Verified/Manual)</th><th>Refunded</th><th>Net Collected</th><th>Outstanding</th></tr></thead>
            <tbody>
              {data.bookedByCurrency.length ? data.bookedByCurrency.map((r) => (
                <tr key={r.currency}>
                  <td><strong>{r.currency}</strong></td>
                  <td>{fmt(r.booked_minor, r.currency)}</td>
                  <td style={{ color: '#16513c', fontWeight: 700 }}>{fmt(r.collected_minor, r.currency)}</td>
                  <td style={{ color: '#8f2d2d' }}>{fmt(r.refunded_minor, r.currency)}</td>
                  <td><strong>{fmt(r.net_minor, r.currency)}</strong></td>
                  <td>{fmt(r.outstanding_minor, r.currency)}</td>
                </tr>
              )) : <tr><td colSpan={6} className="adm-empty">No accepted bookings yet. Quoted amounts are never counted as collected revenue.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="adm-panel">
        <div className="adm-panel-head"><h2>Quoted Pipeline Value (Not Yet Revenue)</h2></div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Currency</th><th>Proposals</th><th>Quoted Total</th></tr></thead>
            <tbody>
              {data.quotedByCurrency.length ? data.quotedByCurrency.map((r) => (
                <tr key={r.currency}><td><strong>{r.currency}</strong></td><td>{r.count}</td><td>{fmt(r.quoted_minor, r.currency)}</td></tr>
              )) : <tr><td colSpan={3} className="adm-empty">No quotations drafted yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
