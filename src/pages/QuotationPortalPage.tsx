import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, Download, Lock, ShieldCheck } from 'lucide-react';

interface PortalData {
  quotation: {
    referenceNumber: string; version: number; title: string; customerName: string;
    destinations: string[]; travelStartDate: string; travelEndDate: string;
    adults: number; children: number;
    itinerary: { day: number; title: string; description: string }[];
    inclusions: string[]; exclusions: string[];
    currency: string;
    lineItems: { description: string; basis: string; quantity: number; lineTotalMinor: number; included: boolean }[];
    subtotalMinor: number; discountMinor: number; taxLabel: string; taxRateBps: number; taxMinor: number;
    totalMinor: number; depositMinor: number; balanceMinor: number;
    validUntil: string; terms: string; status: string; expired: boolean; acceptedAt: string | null;
  };
  booking: {
    id: number; reference_number: string; booking_status: string; payment_status: string;
    currency: string; total_minor: number; amount_received_minor: number; outstanding_minor: number; supplier_confirmed: number;
  } | null;
  schedules: { id: number; label: string; due_date: string; expected_minor: number; paid_minor: number; status: string }[];
  payments: { id: number; reference_number: string; provider: string; currency: string; received_minor: number; status: string; is_verified: number; receipt_number: string | null; created_at: string }[];
  checkout: { configured: boolean; mode: string; keyId: string | null };
}

const fmt = (minor: number, currency: string) =>
  `${currency} ${new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100)}`;

const apiBase = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

export default function QuotationPortalPage() {
  const { token = '' } = useParams();
  const [data, setData] = useState<PortalData | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [acceptName, setAcceptName] = useState('');
  const [consent, setConsent] = useState(false);
  const [revNotes, setRevNotes] = useState('');
  const [payPurpose, setPayPurpose] = useState<'next_installment' | 'full'>('next_installment');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${apiBase}/api/portal/quotations/${encodeURIComponent(token)}`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setError(j.error || 'Unable to open quotation.'); return; }
      setData(j as PortalData);
      setAcceptName((prev) => prev || j.quotation?.customerName || '');
      setError('');
    } catch {
      setError('Unable to reach the quotation service.');
    }
  }, [token]);

  useEffect(() => {
    document.title = 'Private Quotation | Aurelia Journeys';
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    const prev = robots.getAttribute('content');
    robots.setAttribute('content', 'noindex, nofollow');
    return () => {
      if (prev) robots?.setAttribute('content', prev);
      else robots?.remove();
    };
  }, []);

  useEffect(() => { load(); }, [load]);

  async function acceptQuote() {
    if (!data) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`${apiBase}/api/portal/quotations/${encodeURIComponent(token)}/accept`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: data.quotation.version, acceptedName: acceptName, consentGiven: consent }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Acceptance failed.');
      setNotice(`Quotation accepted. Booking ${j.booking?.referenceNumber || ''} created — awaiting payment.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Acceptance failed.');
    } finally { setBusy(false); }
  }

  async function requestRevision() {
    setBusy(true); setError('');
    try {
      const r = await fetch(`${apiBase}/api/portal/quotations/${encodeURIComponent(token)}/request-revision`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notes: revNotes }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not send revision notes.');
      setNotice('Revision request sent to your consultant.'); setRevNotes('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send request.');
    } finally { setBusy(false); }
  }

  async function declineQuote() {
    setBusy(true); setError('');
    try {
      const r = await fetch(`${apiBase}/api/portal/quotations/${encodeURIComponent(token)}/decline`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: 'Declined via customer portal' }),
      });
      if (!r.ok) throw new Error('Unable to decline quotation.');
      setNotice('Quotation marked declined.'); await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error declining quotation.');
    } finally { setBusy(false); }
  }

  async function startCheckout() {
    if (!data) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const r = await fetch(`${apiBase}/api/portal/bookings/${encodeURIComponent(token)}/create-order`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ purpose: payPurpose }),
      });
      const order = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(order.error || 'Unable to start payment.');

      if (order.mode === 'dry_run') {
        const vr = await fetch(`${apiBase}/api/portal/bookings/${encodeURIComponent(token)}/verify-payment`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ razorpay_order_id: order.orderId, razorpay_payment_id: `pay_dry_${Date.now()}`, razorpay_signature: 'dryrun_verified_sig' }),
        });
        const vj = await vr.json().catch(() => ({}));
        if (!vr.ok) throw new Error(vj.error || 'Dry-run verification failed.');
        setNotice(`Dry-run test payment verified (Receipt ${vj.receiptNumber}). No real money was charged.`);
        await load();
        return;
      }

      // Load official Razorpay Checkout script only when authorized keys are active
      await new Promise<void>((resolve, reject) => {
        if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve();
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Failed to load Razorpay Checkout.'));
        document.head.appendChild(s);
      });

      const Rzp = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open(): void } }).Razorpay;
      const rzp = new Rzp({
        key: order.keyId,
        amount: order.amountMinor,
        currency: order.currency,
        name: 'Aurelia Journeys',
        description: `Booking ${data.booking?.reference_number || ''}`,
        order_id: order.orderId,
        handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const vr = await fetch(`${apiBase}/api/portal/bookings/${encodeURIComponent(token)}/verify-payment`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resp),
          });
          const vj = await vr.json().catch(() => ({}));
          if (vr.ok) { setNotice(`Payment verified (Receipt ${vj.receiptNumber}).`); await load(); }
          else setError(vj.error || 'Server payment verification failed.');
        },
        modal: { ondismiss: () => setNotice('Checkout closed before payment completion.') },
      });
      rzp.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to start payment.');
    } finally { setBusy(false); }
  }

  if (error && !data) {
    return (
      <main style={{ minHeight: '100vh', background: '#f7f3ec', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div style={{ maxWidth: 460, background: '#fff', border: '1px solid #ddd5c8', padding: 32, textAlign: 'center' }}>
          <Lock size={24} color="#785936" />
          <h1 style={{ fontFamily: 'var(--font-display)', color: '#10272b' }}>Proposal link unavailable</h1>
          <p style={{ color: '#505b59', fontSize: 14 }}>{error}</p>
        </div>
      </main>
    );
  }
  if (!data) return <main style={{ minHeight: '100vh', background: '#f7f3ec', display: 'grid', placeItems: 'center' }}>Loading proposal…</main>;

  const { quotation: q, booking, schedules, payments, checkout } = data;
  const canAccept = (q.status === 'sent' || q.status === 'viewed') && !q.expired;

  return (
    <main style={{ minHeight: '100vh', background: '#f7f3ec', color: '#171e20', paddingBottom: 64 }}>
      <header style={{ background: '#10272b', color: '#f7f3ec', padding: '44px 20px 36px', borderBottom: '3px solid #c8a477' }}>
        <div style={{ maxWidth: 920, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'end', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.16em', color: '#f0d6b5', textTransform: 'uppercase' }}>
              Aurelia Journeys · {q.referenceNumber} · Version {q.version}
            </div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(30px, 5vw, 46px)', margin: '8px 0 6px', fontWeight: 400 }}>{q.title}</h1>
            <p style={{ margin: 0, fontSize: 14, color: 'rgba(247,243,236,0.85)' }}>
              Prepared for {q.customerName} · {q.destinations.join(', ')} · {q.adults} Adults{q.children ? `, ${q.children} Children` : ''}
            </p>
          </div>
          <a href={`${apiBase}/api/portal/quotations/${encodeURIComponent(token)}/pdf`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: '#c8a477', color: '#10272b', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
            <Download size={14} /> Download PDF
          </a>
        </div>
      </header>

      <div style={{ maxWidth: 920, margin: '28px auto 0', padding: '0 20px', display: 'grid', gap: 20 }}>
        {notice && <div style={{ padding: 14, background: '#dcefe6', border: '1px solid #9ecdb8', color: '#16513c', fontSize: 13 }}>{notice}</div>}
        {error && <div style={{ padding: 14, background: '#fbeeee', border: '1px solid #e2b4b4', color: '#7c2424', fontSize: 13 }}>{error}</div>}

        <section style={{ background: '#fff', border: '1px solid #ddd5c8', padding: 24 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 14px', color: '#10272b' }}>Pricing breakdown</h2>
          <div style={{ display: 'grid', gap: 8, fontSize: 14 }}>
            {q.lineItems.map((li, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, padding: '8px 0', borderBottom: '1px solid #ece7dd' }}>
                <span>{li.included ? '' : '[Optional] '}{li.description} <small style={{ color: '#64716f' }}>({li.basis.replaceAll('_', ' ')}, qty {li.quantity})</small></span>
                <strong style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>{fmt(li.lineTotalMinor, q.currency)}</strong>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6 }}><span>Subtotal</span><span>{fmt(q.subtotalMinor, q.currency)}</span></div>
            {q.discountMinor > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16513c' }}><span>Discount</span><span>-{fmt(q.discountMinor, q.currency)}</span></div>}
            {q.taxRateBps > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{q.taxLabel || 'Tax'} ({(q.taxRateBps / 100).toFixed(2)}%)</span><span>{fmt(q.taxMinor, q.currency)}</span></div>}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700, color: '#10272b', paddingTop: 8, borderTop: '2px solid #10272b' }}>
              <span>Grand total</span><span>{fmt(q.totalMinor, q.currency)}</span>
            </div>
            <div style={{ fontSize: 13, color: '#64716f' }}>
              Deposit: {fmt(q.depositMinor, q.currency)} · Balance: {fmt(q.balanceMinor, q.currency)} · Valid until: {q.validUntil || 'Subject to confirmation'}
            </div>
          </div>
        </section>

        {q.itinerary.length > 0 && (
          <section style={{ background: '#fff', border: '1px solid #ddd5c8', padding: 24 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 14px', color: '#10272b' }}>Proposed itinerary</h2>
            <div style={{ display: 'grid', gap: 12 }}>
              {q.itinerary.map((d) => (
                <div key={d.day} style={{ borderLeft: '2px solid #c8a477', paddingLeft: 14 }}>
                  <strong>Day {String(d.day).padStart(2, '0')} — {d.title}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: '#505b59' }}>{d.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {canAccept && (
          <section style={{ background: '#fff', border: '1px solid #c8a477', padding: 24, display: 'grid', gap: 14 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: 0, color: '#10272b' }}>Review &amp; approve proposal (v{q.version})</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#505b59' }}>
              {q.terms || 'Approving creates a provisional booking awaiting deposit payment and supplier confirmation. Viewing this page does not accept the quotation.'}
            </p>
            <input value={acceptName} onChange={(e) => setAcceptName(e.target.value)} placeholder="Your full name" style={{ height: 42, padding: '0 12px', border: '1px solid #d5cec2' }} />
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              I have reviewed version {q.version} ({fmt(q.totalMinor, q.currency)}) and accept the stated terms.
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" disabled={busy || !consent || acceptName.trim().length < 2} onClick={acceptQuote} style={{ padding: '11px 20px', background: '#10272b', color: '#f7f3ec', border: 0, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={15} /> Accept quotation
              </button>
              <button type="button" disabled={busy} onClick={declineQuote} style={{ padding: '11px 16px', background: '#fff', color: '#8f2d2d', border: '1px solid #d7b2b2', cursor: 'pointer' }}>Decline</button>
            </div>
            <div style={{ borderTop: '1px solid #ece7dd', paddingTop: 12, display: 'grid', gap: 8 }}>
              <textarea rows={2} placeholder="Need changes? Share revision notes for your consultant…" value={revNotes} onChange={(e) => setRevNotes(e.target.value)} style={{ padding: 10, border: '1px solid #d5cec2' }} />
              <button type="button" disabled={busy || revNotes.trim().length < 4} onClick={requestRevision} style={{ justifySelf: 'start', padding: '8px 14px', background: '#faf9f6', border: '1px solid #d5cec2', cursor: 'pointer' }}>Request revision</button>
            </div>
          </section>
        )}

        {booking && (
          <section style={{ background: '#fff', border: '1px solid #10272b', padding: 24, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: 0, color: '#10272b' }}>Booking {booking.reference_number}</h2>
                <small style={{ color: '#64716f' }}>
                  Booking: {booking.booking_status.replaceAll('_', ' ')} · Payment: {booking.payment_status.replaceAll('_', ' ')} · Supplier: {booking.supplier_confirmed ? 'Confirmed' : 'Pending'}
                </small>
              </div>
              <ShieldCheck size={22} color="#16513c" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, fontSize: 13 }}>
              <div style={{ padding: 12, background: '#faf9f6', border: '1px solid #ece7dd' }}><small>TOTAL</small><div style={{ fontWeight: 700 }}>{fmt(booking.total_minor, booking.currency)}</div></div>
              <div style={{ padding: 12, background: '#faf9f6', border: '1px solid #ece7dd' }}><small>PAID</small><div style={{ fontWeight: 700, color: '#16513c' }}>{fmt(booking.amount_received_minor, booking.currency)}</div></div>
              <div style={{ padding: 12, background: '#faf9f6', border: '1px solid #ece7dd' }}><small>OUTSTANDING</small><div style={{ fontWeight: 700, color: '#785936' }}>{fmt(booking.outstanding_minor, booking.currency)}</div></div>
            </div>

            {schedules.length > 0 && (
              <div style={{ display: 'grid', gap: 6, fontSize: 13 }}>
                {schedules.map((s) => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #ece7dd' }}>
                    <span>{s.label} {s.due_date ? `(due ${s.due_date})` : ''}</span>
                    <span>{fmt(s.paid_minor, booking.currency)} / {fmt(s.expected_minor, booking.currency)} · <strong>{s.status}</strong></span>
                  </div>
                ))}
              </div>
            )}

            {booking.outstanding_minor > 0 && (
              <div style={{ display: 'grid', gap: 10, paddingTop: 6 }}>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <label style={{ fontSize: 13 }}><input type="radio" checked={payPurpose === 'next_installment'} onChange={() => setPayPurpose('next_installment')} /> Pay next installment</label>
                  <label style={{ fontSize: 13 }}><input type="radio" checked={payPurpose === 'full'} onChange={() => setPayPurpose('full')} /> Pay full outstanding balance</label>
                </div>
                {checkout.configured ? (
                  <button type="button" disabled={busy} onClick={startCheckout} style={{ justifySelf: 'start', padding: '12px 22px', background: '#10272b', color: '#f7f3ec', border: 0, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <CreditCard size={15} /> {checkout.mode === 'dry_run' ? 'Run dry-run test payment' : `Pay securely via Razorpay (${checkout.mode})`}
                  </button>
                ) : (
                  <div style={{ padding: 12, background: '#f8f1e4', border: '1px solid #d9c5a6', fontSize: 13 }}>
                    Online Razorpay checkout is not configured yet on this server. No card data is collected on this site.
                  </div>
                )}
              </div>
            )}

            {payments.length > 0 && (
              <div style={{ borderTop: '1px solid #ece7dd', paddingTop: 12, fontSize: 12 }}>
                <strong>Payment history</strong>
                {payments.map((p) => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
                    <span>{p.receipt_number || p.reference_number} · {p.provider} · {p.is_verified ? 'Verified' : 'Pending/Manual'}</span>
                    <span>{fmt(p.received_minor, p.currency)} ({p.status})</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
