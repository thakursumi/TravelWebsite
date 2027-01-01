import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Clock3,
  Coins,
  Heart,
  Languages,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { destinationExtras } from '../data/destinationExtras';
import { destinations, getDestination, isRecommendedMonth, packages } from '../data/travel';
import { formatLocation, MONTHS, pluralize, safeDestinationHref, safeStyleHref } from '../lib/filters';
import { ButtonLink, DestinationCard, Eyebrow, Image, keepFocusInside, PackageCard, Reveal, SectionTitle, useSEO, useWishlist } from '../components/Shared';
import { Breadcrumb, useToast } from '../components/ui';
import { NotFoundPage } from './Pages';

export default function DestinationDetailPage() {
  const { slug = '' } = useParams();
  const d = getDestination(slug);
  const save = useWishlist();
  const toast = useToast();
  const [lightbox, setLightbox] = useState(-1);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const lightboxRef = useRef<HTMLDivElement>(null);

  const extra = d ? destinationExtras[d.id] : undefined;
  const gallery = useMemo(() => {
    if (!d) return [];
    if (extra?.gallery?.length) return extra.gallery;
    return [{ src: d.image, alt: formatLocation(d.name, d.country) }];
  }, [d, extra]);

  const schemas = useMemo(() => {
    if (!d) return [];
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const list: Record<string, unknown>[] = [
      {
        '@context': 'https://schema.org',
        '@type': 'TouristDestination',
        name: d.name,
        description: d.intro,
        image: `${origin}${d.image}`,
        url: `${origin}/destinations/${d.slug}`,
        touristType: d.styles,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Destinations', item: `${origin}/destinations` },
          { '@type': 'ListItem', position: 3, name: d.name, item: `${origin}/destinations/${d.slug}` },
        ],
      },
    ];
    if (extra?.faqs?.length) {
      list.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: extra.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }
    return list;
  }, [d, extra]);

  useSEO(
    d ? `${d.name} journeys` : 'Destination not found',
    d?.intro || 'Explore Aurelia Journeys destinations.',
    d ? { image: d.image, jsonLd: schemas } : undefined,
  );

  useEffect(() => {
    if (lightbox < 0) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    lightboxRef.current?.querySelector<HTMLElement>('.lightbox-close')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(-1);
      else if (e.key === 'ArrowRight') setLightbox((idx) => (idx + 1) % gallery.length);
      else if (e.key === 'ArrowLeft') setLightbox((idx) => (idx - 1 + gallery.length) % gallery.length);
      else keepFocusInside(e, lightboxRef.current);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus();
    };
  }, [lightbox, gallery.length]);

  if (!d) return <NotFoundPage />;

  const relatedPackages = packages.filter((p) => p.destinationId === d.id);
  const relatedDestinations = destinations
    .filter((other) => other.id !== d.id && (other.region === d.region || other.styles.some((s) => d.styles.includes(s))))
    .slice(0, 3);
  const saved = save.has(`destination:${d.slug}`);
  const locationLabel = formatLocation(d.name, d.country);

  async function handleShare() {
    const shareUrl = window.location.href;
    const shareData = { title: `${d!.name} | Aurelia Journeys`, text: d!.tagline, url: shareUrl };
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(shareData);
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.notify(`Link copied for ${d!.name}`, 'success');
    } catch {
      toast.notify('Copy the URL from your browser address bar to share.', 'info');
    }
  }

  return (
    <>
      <section className="destination-detail-hero">
        <Image src={d.image} alt={locationLabel} loading="eager" />
        <div className="detail-hero-shade" aria-hidden="true" />
        <div className="destination-detail-copy">
          <Breadcrumb light items={[{ label: 'Home', to: '/' }, { label: 'Destinations', to: '/destinations' }, { label: d.name }]} />
          <Eyebrow>{d.domestic ? d.region : `${d.country} · ${d.region}`}</Eyebrow>
          <h1>{d.name}<em>.</em></h1>
          <p className="dest-hero-summary">{d.tagline}</p>
          <div className="dest-hero-actions">
            <ButtonLink to={`/plan-your-trip?destination=${encodeURIComponent(d.id)}`} variant="gold">
              Plan a trip
            </ButtonLink>
            <a href="#journeys" className="button button-glass">
              Explore {relatedPackages.length} {pluralize(relatedPackages.length, 'journey')}
            </a>
            <button
              type="button"
              className={`button button-glass ${saved ? 'is-saved' : ''}`}
              aria-pressed={saved}
              onClick={() => save.toggle(`destination:${d.slug}`)}
            >
              <Heart size={16} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              {saved ? 'Saved' : 'Save'}
            </button>
            <button type="button" className="button button-glass" onClick={handleShare} aria-label={`Share ${d.name}`}>
              <Share2 size={16} aria-hidden="true" /> Share
            </button>
          </div>
        </div>
        <div className="detail-hero-meta">
          <span>{d.coordinates}</span>
          <span>BEST TIME · {d.bestTime}</span>
        </div>
      </section>

      <section className="destination-intro section-pad">
        <div>
          <Eyebrow>THE PLACE, IN ITS OWN TIME</Eyebrow>
          <h2>{d.name},<br /><em>beautifully considered.</em></h2>
        </div>
        <div>
          <p>{d.intro}</p>
          <div className="destination-facts-grid">
            <div className="dest-fact-item">
              <CalendarDays size={18} aria-hidden="true" />
              <small>BEST TIME TO VISIT</small>
              <strong>{d.bestTime}</strong>
            </div>
            <div className="dest-fact-item">
              <Clock3 size={18} aria-hidden="true" />
              <small>SUGGESTED STAY</small>
              <strong>{d.duration}</strong>
            </div>
            {extra && (
              <>
                <div className="dest-fact-item">
                  <Coins size={18} aria-hidden="true" />
                  <small>LOCAL CURRENCY</small>
                  <strong>{extra.currency}</strong>
                </div>
                <div className="dest-fact-item">
                  <Languages size={18} aria-hidden="true" />
                  <small>LANGUAGES</small>
                  <strong>{extra.languages}</strong>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="season-timeline-section" aria-label="Best time to visit calendar">
        <div className="season-timeline-head">
          <div>
            <Eyebrow>WHEN TO GO</Eyebrow>
            <h2>Follow the<br /><em>season.</em></h2>
          </div>
          <p>{extra?.climateOverview || `Typical recommended travel window: ${d.bestTime}.`}</p>
        </div>
        <div className="season-months-grid">
          {MONTHS.map((month) => {
            const best = isRecommendedMonth(d.bestTime, month);
            return (
              <Link
                key={month}
                to={`/packages?destination=${encodeURIComponent(d.id)}&month=${encodeURIComponent(month)}`}
                className={`season-month-pill ${best ? 'is-best' : ''}`}
                aria-label={`${month}: ${best ? 'Recommended season' : 'Shoulder season'} — view ${d.name} journeys`}
              >
                <strong>{month.slice(0, 3)}</strong>
                <span>{best ? 'Best' : 'Check'}</span>
              </Link>
            );
          })}
        </div>
        <p className="season-disclaimer">
          General seasonal guide only; weather patterns vary each year. Select any month to browse {d.name} journeys.
        </p>
      </section>

      <section className="experience-notes section-pad">
        <SectionTitle eyebrow="SIGNATURE EXPERIENCES" title={<>Moments to<br /><em>look forward to.</em></>} />
        <div className="note-list">
          {d.experiences.map((x, i) => (
            <Reveal className="note-row" key={x}>
              <span>0{i + 1}</span>
              <h3>{x}</h3>
              <Link to={safeDestinationHref(d.id)} aria-label={`Explore ${d.name} journeys featuring ${x}`}>
                <ArrowRight />
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="destination-gallery section-pad">
        <div className="destination-gallery-heading">
          <div>
            <Eyebrow>A DIFFERENT POINT OF VIEW</Eyebrow>
            <h2>Look a little<br /><em>closer.</em></h2>
          </div>
        </div>
        <div className="gallery-row is-interactive">
          {gallery.map((photo, i) => (
            <button
              type="button"
              key={photo.src}
              className="gallery-tile-btn"
              onClick={() => setLightbox(i)}
              aria-label={`Open photograph ${i + 1} of ${gallery.length}: ${photo.alt}`}
            >
              <Image src={photo.src} alt={photo.alt} />
              <span className="gallery-tile-badge" aria-hidden="true">0{i + 1} / 0{gallery.length}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="destination-tips">
        <div className="tip-icon" aria-hidden="true"><Sparkles /></div>
        <div>
          <Eyebrow>A LITTLE LOCAL WISDOM</Eyebrow>
          <h2>Worth knowing<br /><em>before you go.</em></h2>
          <p>{d.tip}</p>
        </div>
        <div className="style-tags">
          <span>TRAVEL STYLES IN {d.name.toUpperCase()}</span>
          {d.styles.map((x) => (
            <Link key={x} to={safeStyleHref(x, d.id)}>
              {x}
            </Link>
          ))}
        </div>
      </section>

      <section id="journeys" className="related-packages section-pad">
        <div className="section-heading-row">
          <SectionTitle eyebrow="CURATED FOR THIS PLACE" title={<>Journeys to<br /><em>{d.name}.</em></>} />
          {relatedPackages.length > 0 && (
            <Link to={safeDestinationHref(d.id)} className="text-link">
              All {d.name} journeys <ArrowRight size={16} />
            </Link>
          )}
        </div>
        {relatedPackages.length > 0 ? (
          <div className="package-grid">
            {relatedPackages.slice(0, 3).map((p, i) => <PackageCard item={p} index={i} key={p.id} />)}
          </div>
        ) : (
          <div className="dest-empty-packages">
            <h3>Craft a custom {d.name} itinerary.</h3>
            <p>We do not list a fixed sample package for {d.name} yet. Start a bespoke brief tailored to your dates and style.</p>
            <ButtonLink to={`/plan-your-trip?destination=${encodeURIComponent(d.id)}`} variant="dark">
              Plan a trip to {d.name}
            </ButtonLink>
          </div>
        )}
      </section>

      {extra && (
        <section className="dest-practical-section">
          <SectionTitle eyebrow="PRACTICAL NOTES" title={<>Planning the<br /><em>details.</em></>} />
          <div className="dest-practical-grid">
            <article className="dest-practical-card">
              <Eyebrow>GETTING AROUND</Eyebrow>
              <h3>Transport</h3>
              <p>{extra.transport}</p>
            </article>
            <article className="dest-practical-card">
              <Eyebrow>LOCAL CUSTOMS</Eyebrow>
              <h3>Etiquette</h3>
              <p>{extra.etiquette}</p>
            </article>
            <article className="dest-practical-card">
              <Eyebrow>ENTRY &amp; ADVISORIES</Eyebrow>
              <h3>Visa guidance</h3>
              <p>{extra.entryGuidance}</p>
            </article>
            <article className="dest-practical-card">
              <Eyebrow>MOBILITY &amp; ACCESS</Eyebrow>
              <h3>Accessibility</h3>
              <p>{extra.accessibilityNote}</p>
            </article>
          </div>
          <p className="dest-review-note">
            Practical travel guidance reviewed {extra.reviewedAt}. Always confirm entry rules and advisories with official government authorities prior to departure.
          </p>
        </section>
      )}

      {extra?.faqs?.length ? (
        <section className="dest-faq-section">
          <Eyebrow>FREQUENTLY ASKED</Eyebrow>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(32px, 4vw, 48px)', color: 'var(--color-primary)', margin: '12px 0 22px' }}>
            Questions about <em>{d.name}.</em>
          </h2>
          {extra.faqs.map((item, i) => (
            <div className="faq-item" key={item.question}>
              <button type="button" onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i}>
                <span>{item.question}</span>
                <ChevronDown size={17} aria-hidden="true" />
              </button>
              <AnimatePresence>
                {openFaq === i && (
                  <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                    {item.answer}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </section>
      ) : null}

      {relatedDestinations.length > 0 && (
        <section className="related-destinations-section">
          <div className="section-heading-row">
            <SectionTitle eyebrow="SIMILAR HORIZONS" title={<>You may also<br /><em>love.</em></>} />
            <Link to="/destinations" className="text-link">All {destinations.length} destinations <ArrowRight size={16} /></Link>
          </div>
          <div className="related-destinations-grid">
            {relatedDestinations.map((item) => <DestinationCard item={item} key={item.id} showMeta />)}
          </div>
        </section>
      )}

      <section className="destination-bottom-cta">
        <Eyebrow>LET THE PLACE INSPIRE YOU</Eyebrow>
        <h2>Make this journey<br /><em>your own.</em></h2>
        <ButtonLink to={`/plan-your-trip?destination=${encodeURIComponent(d.id)}`} variant="gold">
          Plan a trip to {d.name}
        </ButtonLink>
      </section>

      {lightbox >= 0 && (
        <div ref={lightboxRef} className="lightbox" role="dialog" aria-modal="true" aria-label={`${d.name} photo gallery`}>
          <button type="button" className="lightbox-close" onClick={() => setLightbox(-1)} aria-label="Close gallery"><X /></button>
          {gallery.length > 1 && (
            <button type="button" className="lightbox-prev" onClick={() => setLightbox((lightbox - 1 + gallery.length) % gallery.length)} aria-label="Previous photo">
              <ArrowLeft />
            </button>
          )}
          <Image src={gallery[lightbox].src} alt={gallery[lightbox].alt} loading="eager" />
          {gallery.length > 1 && (
            <button type="button" className="lightbox-next" onClick={() => setLightbox((lightbox + 1) % gallery.length)} aria-label="Next photo">
              <ArrowRight />
            </button>
          )}
          <span>0{lightbox + 1} / 0{gallery.length} · {gallery[lightbox].alt}</span>
        </div>
      )}
    </>
  );
}
