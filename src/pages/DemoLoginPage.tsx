import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import '../styles/admin.css';

const apiBase = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

const highlights = [
  '20 destinations, 40 packages & visual itinerary builder',
  '100 fictional customers, 60 CRM leads & Kanban pipeline',
  '35 quotations with real PDF generation & approval simulator',
  '25 bookings, payment success/failure simulator & receipt PDFs',
  'Isolated Homepage CMS, Experiences, Stays & SEO Manager',
  '6-role permission sandbox, automations & audit log trail',
];

export default function DemoLoginPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Explore Super Admin Demo | Aurelia Journeys';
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

  async function launchDemo() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${apiBase}/api/demo/session`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 404 && !apiBase) {
          throw new Error('The Aurelia API server is not connected on this deployment yet. Connect the backend API to launch an isolated demo session.');
        }
        throw new Error(json.error || 'Unable to start demo session.');
      }
      navigate('/demo-admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="demo-login-page">
      <div className="demo-login-shell">
        <div className="demo-login-card">
          <img src="/icons/logo-dark.svg" alt="Aurelia Journeys" className="demo-login-logo" />
          <span className="eyebrow">
            <Sparkles size={13} aria-hidden="true" style={{ marginRight: 6, verticalAlign: '-2px' }} />
            INTERACTIVE SANDBOX · ISOLATED PER VISITOR
          </span>
          <h1>Super Admin Demo</h1>
          <p className="demo-login-lead">
            Explore the complete Aurelia Journeys operations platform—CRM, itinerary builder, quotations, bookings, CMS and analytics—inside your own private demonstration workspace.
          </p>

          <ul className="demo-login-list">
            {highlights.map((item) => (
              <li key={item}>
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="demo-cred-box">
            <ShieldCheck size={16} aria-hidden="true" />
            <div>
              <strong>One-click isolated access</strong>
              <span>No personal email, phone, or production password required. Demo identity: <code>demo-admin@example.com</code> (valid only inside your private sandbox session).</span>
            </div>
          </div>

          {error && <div className="adm-error" role="alert" style={{ marginBottom: 14 }}>{error}</div>}

          <div className="demo-login-actions">
            <button type="button" className="adm-btn demo-launch-btn" onClick={launchDemo} disabled={busy}>
              {busy ? 'Preparing isolated sandbox…' : 'Explore Super Admin Demo'}
              <ArrowRight size={16} />
            </button>
            <Link to="/" className="adm-btn is-ghost">
              <ArrowLeft size={15} /> Return to Website
            </Link>
          </div>

          <p className="adm-login-note">
            All records are fictional synthetic datasets using reserved <code>@example.com</code> addresses. Payments, emails and WhatsApp dispatches are simulated—no real charges or messages occur, and production data is never exposed.
          </p>
        </div>
      </div>
    </div>
  );
}
