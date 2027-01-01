import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Sparkles } from 'lucide-react';
import { formatINR } from '../data/travel';
import '../styles/admin.css';

interface PreviewData {
  sessionId: string;
  homepage: {
    announcement: string; hero_eyebrow: string; hero_headline: string;
    hero_subcopy: string; featured_destination_id: string; show_seasonal_strip: number;
  };
  destinations: { id: string; name: string; country: string; region: string; image: string; tagline: string; best_time: string; duration: string }[];
  packages: { id: string; title: string; country: string; duration_days: number; duration_nights: number; price_from_inr: number; hero_image: string; category: string }[];
  experiences: { id: string; title: string; category: string; duration: string; price_from_inr: number; summary: string }[];
  accommodations: { id: string; name: string; tier: string; room_style: string; nightly_inr: number }[];
  journal: { slug: string; title: string; category: string; reading_time: number; image: string; excerpt: string }[];
}

const apiBase = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

export default function DemoPreviewPage() {
  const [data, setData] = useState<PreviewData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Isolated Demo Website Preview | Aurelia Journeys';
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    const prev = robots.getAttribute('content');
    robots.setAttribute('content', 'noindex, nofollow');

    fetch(`${apiBase}/api/demo/preview`, { credentials: 'include' })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'Demo session missing or expired.');
        setData(j as PreviewData);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to load demo preview.'));

    return () => {
      if (prev) robots?.setAttribute('content', prev);
      else robots?.remove();
    };
  }, []);

  if (error) {
    return (
      <div className="demo-login-page">
        <div className="demo-login-card" style={{ textAlign: 'center' }}>
          <Compass size={26} color="#785936" style={{ margin: '0 auto 10px' }} />
          <h1 style={{ fontSize: 30 }}>Start a demo session first</h1>
          <p>{error}</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18 }}>
            <Link to="/demo-login" className="adm-btn">Launch Demo</Link>
            <Link to="/" className="adm-btn is-ghost">Return to Website</Link>
          </div>
        </div>
      </div>
    );
  }
  if (!data) return <div className="adm-empty">Loading isolated session preview…</div>;

  const featuredDest = data.destinations.find((d) => d.id === data.homepage.featured_destination_id) || data.destinations[0];

  return (
    <div className="demo-preview-page">
      <div className="demo-bar">
        <div>
          <strong><Sparkles size={13} style={{ marginRight: 6, verticalAlign: '-2px' }} />Isolated Demo Website Preview</strong>
          <span>Session <code>{data.sessionId}</code> · Shows live CMS changes strictly from your sandbox (never alters the real site).</span>
        </div>
        <div className="demo-bar-actions">
          <Link to="/demo-admin" className="demo-bar-btn is-accent">Back to Demo Admin</Link>
          <Link to="/" className="demo-bar-btn is-exit"><ArrowLeft size={13} /> Public Site</Link>
        </div>
      </div>

      {data.homepage.announcement && (
        <div className="demo-preview-announcement">{data.homepage.announcement}</div>
      )}

      <section className="demo-preview-hero" style={{ backgroundImage: `linear-gradient(120deg, rgba(16,39,43,0.88), rgba(16,39,43,0.45)), url(${featuredDest?.image || '/images/hero/amalfi-coast.jpg'})` }}>
        <div className="demo-preview-wrap">
          <span className="eyebrow" style={{ color: '#f0d6b5' }}>{data.homepage.hero_eyebrow}</span>
          <h1>{data.homepage.hero_headline}</h1>
          <p>{data.homepage.hero_subcopy}</p>
          {featuredDest && <small style={{ color: '#f0d6b5' }}>Featured Destination: <strong>{featuredDest.name}</strong> ({featuredDest.country})</small>}
        </div>
      </section>

      <div className="demo-preview-wrap demo-preview-body">
        <section>
          <h2>Published Destinations ({data.destinations.length})</h2>
          <div className="demo-preview-grid">
            {data.destinations.map((d) => (
              <article key={d.id} className="demo-preview-card">
                <img src={d.image} alt={d.name} />
                <div>
                  <small>{d.region} · {d.country}</small>
                  <h3>{d.name}</h3>
                  <p>{d.tagline}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section>
          <h2>Published Journeys ({data.packages.length} shown)</h2>
          <div className="demo-preview-grid">
            {data.packages.slice(0, 12).map((p) => (
              <article key={p.id} className="demo-preview-card">
                <img src={p.hero_image} alt={p.title} />
                <div>
                  <small>{p.category} · {p.duration_nights}N/{p.duration_days}D</small>
                  <h3>{p.title}</h3>
                  <p>From {formatINR(p.price_from_inr)} (Demo indicative)</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section>
          <h2>Published Experiences ({data.experiences.length}) &amp; Stays ({data.accommodations.length})</h2>
          <div className="demo-preview-two">
            <div className="adm-panel">
              {data.experiences.map((e) => (
                <div key={e.id} className="demo-preview-row"><strong>{e.title}</strong><span>{e.duration} · {formatINR(e.price_from_inr)}</span></div>
              ))}
            </div>
            <div className="adm-panel">
              {data.accommodations.map((a) => (
                <div key={a.id} className="demo-preview-row"><strong>{a.name}</strong><span>{a.tier} · {formatINR(a.nightly_inr)}/night</span></div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
