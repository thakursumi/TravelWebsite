import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CalendarDays,
  Car,
  Check,
  ChevronDown,
  Clock3,
  Download,
  Heart,
  MapPin,
  Plane,
  Share2,
  ShieldCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { destinationExtras } from '../data/destinationExtras';
import { packageRoutes, packageSpecificFaqs } from '../data/packageRoutes';
import { formatINR, getDestination, getPackage, packages } from '../data/travel';
import { formatLocation } from '../lib/filters';
import { downloadItineraryPdf } from '../lib/itineraryPdf';
import { getSimilarPackages } from '../lib/packages';
import { ButtonLink, Eyebrow, Image, keepFocusInside, useSEO, useWishlist } from '../components/Shared';
import { Breadcrumb, useToast } from '../components/ui';
import { PackageMarketplaceCard } from '../components/PackageMarketplaceCard';
import { EnquiryForm } from '../components/EnquiryForm';
import { NotFoundPage } from './Pages';

const NAV_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'itinerary', label: 'Itinerary' },
  { id: 'route', label: 'Route' },
  { id: 'stay', label: 'Stay' },
  { id: 'inclusions', label: 'Inclusions' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faqs', label: 'FAQs' },
] as const;

export default function PackageDetailPage() {
  const { slug = '' } = useParams();
  const pkg = getPackage(slug);
  const destination = pkg ? getDestination(pkg.destinationId) : undefined;
  const extra = destination ? destinationExtras[destination.id] : undefined;
  const wish = useWishlist();
  const toast = useToast();
  const reduce = useReducedMotion();

  const [lightbox, setLightbox] = useState(-1);
  const [expandedDays, setExpandedDays] = useState<Set<number>>(() => new Set([1]));
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const lightboxRef = useRef<HTMLDivElement>(null);

  // Reset day accordion when navigating between packages
  useEffect(() => {
    setExpandedDays(new Set([1]));
    setOpenFaq(0);
    setActiveSection('overview');
  }, [slug]);

  const gallery = useMemo(() => {
    if (!pkg || !destination) return [];
    const seen = new Set<string>();
    const list: { src: string; alt: string }[] = [];
    const push = (src: string, alt: string) => {
      if (!src || seen.has(src)) return;
      seen.add(src);
      list.push({ src, alt });
    };
    push(pkg.heroImage, `${pkg.title} — ${formatLocation(destination.name, destination.country)}`);
    for (const item of extra?.gallery || []) push(item.src, item.alt);
    for (const src of pkg.gallery) push(src, `${pkg.title} mood view`);
    return list;
  }, [pkg, destination, extra]);

  const faqs = useMemo(() => {
    if (!pkg) return [];
    const specific = packageSpecificFaqs[pkg.id] || [];
    return [...specific, ...pkg.faq];
  }, [pkg]);

  const routeStops = useMemo(() => (pkg ? packageRoutes[pkg.id] || [] : []), [pkg]);
  const similar = useMemo(() => (pkg ? getSimilarPackages([pkg], packages, 3) : []), [pkg]);

  const jsonLd = useMemo(() => {
    if (!pkg || !destination) return [];
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'TouristTrip',
        name: pkg.title,
        description: pkg.summary,
        image: `${origin}${pkg.heroImage}`,
        url: `${origin}/packages/${pkg.slug}`,
        touristType: pkg.travelStyles,
        itinerary: {
          '@type': 'ItemList',
          numberOfItems: pkg.durationDays,
          itemListElement: pkg.dayWiseItinerary.map((day) => ({
            '@type': 'ListItem',
            position: day.day,
            name: `Day ${day.day}: ${day.title}`,
            description: day.description,
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Journeys', item: `${origin}/packages` },
          { '@type': 'ListItem', position: 3, name: pkg.title, item: `${origin}/packages/${pkg.slug}` },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ];
  }, [pkg, destination, faqs]);

  useSEO(
    pkg ? pkg.title : 'Journey not found',
    pkg?.summary || 'Explore Aurelia Journeys curated travel experiences.',
    pkg ? { image: pkg.heroImage, jsonLd } : undefined,
  );

  // Active sticky section tracker via IntersectionObserver
  useEffect(() => {
    if (!pkg || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) setActiveSection(visible[0].target.id);
      },
      { rootMargin: '-140px 0px -55% 0px', threshold: 0.05 },
    );
    NAV_SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [pkg]);

  // Lightbox keyboard & focus trap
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

  if (!pkg || !destination) return <NotFoundPage />;

  const locationLabel = formatLocation(destination.name, destination.country);
  const wishKey = `package:${pkg.slug}`;
  const isSaved = wish.has(wishKey);
  const countLabel = String(gallery.length).padStart(2, '0');
  const allExpanded = expandedDays.size === pkg.dayWiseItinerary.length;

  const toggleDay = (day: number) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  };

  const expandAllDays = () => setExpandedDays(new Set(pkg.dayWiseItinerary.map((d) => d.day)));
  const collapseAllDays = () => setExpandedDays(new Set());

  async function handleShare() {
    const shareUrl = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: `${pkg!.title} | Aurelia Journeys`, text: pkg!.summary, url: shareUrl });
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.notify(`Link copied for ${pkg!.title}`, 'success');
    } catch {
      toast.notify('Copy the URL from your browser address bar to share.', 'info');
    }
  }

  function handleDownloadPdf() {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      downloadItineraryPdf(pkg!, destination!);
      toast.notify(`Downloaded ${pkg!.title} sample PDF`, 'success');
    } catch {
      toast.notify('Unable to generate PDF in this browser.', 'error');
    } finally {
      window.setTimeout(() => setDownloadingPdf(false), 400);
    }
  }

  return (
    <div className="pd-page">
      {/* HERO & ASYMMETRIC GALLERY */}
      <section className="pd-hero-wrap">
        <div className={`pd-gallery-mosaic ${gallery.length >= 3 ? 'has-thumbs' : ''}`}>
          <button
            type="button"
            className="pd-mosaic-primary"
            onClick={() => setLightbox(0)}
            aria-label={`Open photograph 1 of ${gallery.length}: ${gallery[0]?.alt || pkg.title}`}
          >
            <Image src={gallery[0].src} alt={gallery[0].alt} loading="eager" />
            <span className="pd-mosaic-shade" aria-hidden="true" />
          </button>

          {gallery.length >= 3 && (
            <div className="pd-mosaic-stack">
              {gallery.slice(1, 3).map((img, i) => (
                <button
                  key={img.src}
                  type="button"
                  className="pd-mosaic-thumb"
                  onClick={() => setLightbox(i + 1)}
                  aria-label={`Open photograph ${i + 2} of ${gallery.length}: ${img.alt}`}
                >
                  <Image src={img.src} alt={img.alt} loading="eager" />
                  {i === 1 && gallery.length > 3 && (
                    <span className="pd-mosaic-more">+{gallery.length - 3} more</span>
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="pd-hero-overlay">
            <Breadcrumb
              light
              items={[
                { label: 'Home', to: '/' },
                { label: 'Journeys', to: '/packages' },
                { label: pkg.title },
              ]}
            />
            <Eyebrow>{pkg.type} · {pkg.category} JOURNEY</Eyebrow>
            <h1>{pkg.title}</h1>
            <p className="pd-hero-location">
              <MapPin size={15} aria-hidden="true" />
              <Link to={`/destinations/${destination.slug}`}>{locationLabel}</Link>
              <span aria-hidden="true">·</span>
              <span>{pkg.durationDays} days / {pkg.durationNights} nights</span>
            </p>
            <div className="pd-hero-actions">
              <button
                type="button"
                className="pd-hero-btn is-solid"
                onClick={() => setLightbox(0)}
              >
                View gallery ({countLabel})
              </button>
              <button
                type="button"
                className="pd-hero-btn"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
              >
                <Download size={15} aria-hidden="true" />
                {downloadingPdf ? 'Preparing PDF…' : 'Sample PDF'}
              </button>
              <button
                type="button"
                className={`pd-hero-btn ${isSaved ? 'is-saved' : ''}`}
                aria-pressed={isSaved}
                onClick={() => wish.toggle(wishKey)}
              >
                <Heart size={15} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
                {isSaved ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                className="pd-hero-btn"
                onClick={handleShare}
                aria-label={`Share ${pkg.title}`}
              >
                <Share2 size={15} aria-hidden="true" />
                Share
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ESSENTIAL FACTS STRIP */}
      <div className="pd-facts-bar section-pad">
        <div className="pd-facts-inner">
          <div>
            <Clock3 size={16} aria-hidden="true" />
            <span><small>DURATION</small><strong>{pkg.durationDays} days / {pkg.durationNights} nights</strong></span>
          </div>
          <div>
            <BedDouble size={16} aria-hidden="true" />
            <span><small>STAY STANDARD</small><strong>{pkg.hotelCategory}</strong></span>
          </div>
          <div>
            <UtensilsCrossed size={16} aria-hidden="true" />
            <span><small>MEALS</small><strong>{pkg.mealsIncluded}</strong></span>
          </div>
          <div>
            <Car size={16} aria-hidden="true" />
            <span><small>TRANSFERS</small><strong>{pkg.transferIncluded ? 'Private included' : 'Optional'}</strong></span>
          </div>
          <div>
            <Plane size={16} aria-hidden="true" />
            <span><small>FLIGHTS</small><strong>{pkg.flightIncluded ? 'Included' : 'Not included'}</strong></span>
          </div>
          <div className="pd-fact-price">
            <span>
              <small>ILLUSTRATIVE FROM</small>
              <strong>{formatINR(pkg.priceFromINR)} <em>/ person</em></strong>
            </span>
          </div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div className="pd-layout">
        <div className="pd-main">
          {/* STICKY SECTION NAV */}
          <nav className="pd-anchor-nav" aria-label="Journey sections">
            {NAV_SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={activeSection === s.id ? 'is-active' : ''}
                aria-current={activeSection === s.id ? 'location' : undefined}
              >
                {s.label}
              </a>
            ))}
          </nav>

          {/* OVERVIEW */}
          <section id="overview" className="pd-section">
            <Eyebrow>A JOURNEY, BEAUTIFULLY CONSIDERED</Eyebrow>
            <p className="pd-lead">{pkg.summary}</p>
            <div className="pd-style-row">
              {pkg.travelStyles.map((s) => (
                <Link key={s} to={`/packages?destination=${encodeURIComponent(destination.id)}&style=${encodeURIComponent(s)}`}>
                  {s}
                </Link>
              ))}
              <Link to={`/destinations/${destination.slug}`} className="pd-dest-guide-link">
                Explore {destination.name} guide <ArrowRight size={13} />
              </Link>
            </div>
          </section>

          {/* HIGHLIGHTS */}
          <section id="highlights" className="pd-section">
            <Eyebrow>SIGNATURE MOMENTS</Eyebrow>
            <h2>Small moments.<br /><em>Lasting memories.</em></h2>
            <p className="pd-sec-copy">Illustrative highlights drawn from the sample itinerary below; experiences can be adapted around your dates and pace.</p>
            <div className="pd-highlights-grid">
              {pkg.highlights.map((h, i) => {
                const thumb = gallery[i % gallery.length];
                return (
                  <article key={h} className="pd-highlight-card">
                    <div className="pd-highlight-media">
                      <Image src={thumb.src} alt={`${h} in ${destination.name}`} />
                      <span className="pd-highlight-num">0{i + 1}</span>
                    </div>
                    <div className="pd-highlight-body">
                      <span className="eyebrow">{destination.name} · Sample highlight</span>
                      <h3>{h}</h3>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* INTERACTIVE DAY-WISE ITINERARY */}
          <section id="itinerary" className="pd-section">
            <div className="pd-section-top">
              <div>
                <Eyebrow>CUSTOMIZABLE SAMPLE ITINERARY</Eyebrow>
                <h2>The journey,<br /><em>day by day.</em></h2>
              </div>
              <div className="pd-itinerary-controls">
                <button
                  type="button"
                  className="pd-text-btn"
                  onClick={allExpanded ? collapseAllDays : expandAllDays}
                >
                  {allExpanded ? 'Collapse all' : 'Expand all'}
                </button>
                <button
                  type="button"
                  className="pd-text-btn"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                >
                  <Download size={14} aria-hidden="true" /> PDF
                </button>
              </div>
            </div>
            <p className="pd-sec-copy">
              {pkg.durationDays} days / {pkg.durationNights} nights starting outline. Every stop, stay and pace can be reshaped during personalization.
            </p>
            <ol className="pd-timeline">
              {pkg.dayWiseItinerary.map((day) => {
                const isOpen = expandedDays.has(day.day);
                return (
                  <li key={day.day} className={`pd-day ${isOpen ? 'is-open' : ''}`}>
                    <span className="pd-day-dot" aria-hidden="true" />
                    <button
                      type="button"
                      className="pd-day-trigger"
                      aria-expanded={isOpen}
                      onClick={() => toggleDay(day.day)}
                    >
                      <span className="pd-day-num">DAY {String(day.day).padStart(2, '0')}</span>
                      <span className="pd-day-title">{day.title}</span>
                      <ChevronDown size={18} aria-hidden="true" />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          className="pd-day-panel"
                          initial={reduce ? false : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={{ duration: reduce ? 0 : 0.24 }}
                        >
                          <p>{day.description}</p>
                          <div className="pd-day-meta">
                            <span><MapPin size={12} aria-hidden="true" /> {destination.name}</span>
                            {day.day > 1 && <span><UtensilsCrossed size={12} aria-hidden="true" /> {pkg.mealsIncluded}</span>}
                            {(day.day === 1 || day.day === pkg.durationDays) && pkg.transferIncluded && (
                              <span><Car size={12} aria-hidden="true" /> Private transfer</span>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* ORDERED ROUTE OVERVIEW */}
          {routeStops.length > 0 && (
            <section id="route" className="pd-section">
              <Eyebrow>GEOGRAPHIC FLOW</Eyebrow>
              <h2>Route <em>overview.</em></h2>
              <p className="pd-sec-copy">
                Ordered stops drawn from the sample itinerary ({destination.coordinates}). Exact drive times, rail timings and map pins are finalized with confirmed arrangements.
              </p>
              <ol className="pd-route-list">
                {routeStops.map((stop, idx) => (
                  <li key={`${stop.name}-${idx}`} className="pd-route-stop">
                    <span className="pd-route-index">{String(idx + 1).padStart(2, '0')}</span>
                    <div>
                      <span className="pd-route-role">{stop.role}</span>
                      <h3>{stop.name}</h3>
                      <p>{stop.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* ACCOMMODATION STANDARD */}
          <section id="stay" className="pd-section">
            <Eyebrow>ACCOMMODATION &amp; COMFORT</Eyebrow>
            <h2>Where you <em>rest.</em></h2>
            <div className="pd-stay-card">
              <div className="pd-stay-media">
                <Image
                  src={gallery[1]?.src || gallery[0].src}
                  alt={`Illustrative hospitality mood for ${destination.name} (not a specific property)`}
                />
              </div>
              <div className="pd-stay-body">
                <span className="eyebrow">SAMPLE STAY CATEGORY</span>
                <h3>{pkg.hotelCategory}</h3>
                <p>
                  {pkg.durationNights} nights planned across {destination.name}. Specific hotel names, room categories and availability are selected and confirmed only during personalized quotation—no property is reserved or pictured as a confirmed partner here.
                </p>
                <div className="pd-stay-specs">
                  <span><UtensilsCrossed size={14} aria-hidden="true" /> {pkg.mealsIncluded}</span>
                  <span><CalendarDays size={14} aria-hidden="true" /> Best window: {destination.bestTime}</span>
                </div>
              </div>
            </div>
          </section>

          {/* INCLUSIONS & EXCLUSIONS */}
          <section id="inclusions" className="pd-section">
            <Eyebrow>TRANSPARENT SCOPE</Eyebrow>
            <h2>What’s part of<br /><em>the journey.</em></h2>
            <div className="pd-inc-grid">
              <div className="pd-inc-col is-in">
                <h3>Included in sample scope</h3>
                <ul>
                  {pkg.inclusions.map((x) => (
                    <li key={x}><Check size={15} aria-hidden="true" /><span>{x}</span></li>
                  ))}
                </ul>
              </div>
              <div className="pd-inc-col is-out">
                <h3>Not included</h3>
                <ul>
                  {pkg.exclusions.map((x) => (
                    <li key={x}><X size={15} aria-hidden="true" /><span>{x}</span></li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="pd-notes-grid">
              <div>
                <small>VISA &amp; ENTRY NOTES</small>
                <p>{pkg.visaInformation}</p>
              </div>
              <div>
                <small>LOCAL PLANNING TIP</small>
                <p>{destination.tip}</p>
              </div>
            </div>
          </section>

          {/* PRICING & PERSONALIZATION */}
          <section id="pricing" className="pd-section">
            <Eyebrow>PRICING TRANSPARENCY</Eyebrow>
            <h2>Illustrative starting<br /><em>estimate.</em></h2>
            <div className="pd-pricing-box">
              <div className="pd-pricing-main">
                <small>SAMPLE ESTIMATE FROM</small>
                <strong>{formatINR(pkg.priceFromINR)} <span>per person</span></strong>
                <p>{pkg.durationDays} days / {pkg.durationNights} nights · Based on sample twin-sharing itinerary parameters.</p>
              </div>
              <div className="pd-pricing-factors">
                <strong>What shapes your final quotation:</strong>
                <ul>
                  <li>Travel dates &amp; seasonal hotel demand</li>
                  <li>Room occupancy, stay tier &amp; extra nights</li>
                  <li>Domestic/international flights &amp; visa fees</li>
                  <li>Private excursions &amp; optional upgrades</li>
                </ul>
              </div>
              <div className="pd-pricing-actions">
                <ButtonLink to={`/plan-your-trip?destination=${encodeURIComponent(destination.id)}`} variant="gold">
                  Customize in trip planner
                </ButtonLink>
                <button type="button" className="button button-outline" onClick={handleDownloadPdf} disabled={downloadingPdf}>
                  <Download size={15} aria-hidden="true" /> Download sample PDF
                </button>
              </div>
            </div>
          </section>

          {/* FAQS */}
          <section id="faqs" className="pd-section">
            <Eyebrow>A FEW GOOD QUESTIONS</Eyebrow>
            <h2>Before you <em>set off.</em></h2>
            {faqs.map((item, i) => (
              <div className="faq-item" key={item.question}>
                <button type="button" onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i}>
                  <span>{item.question}</span>
                  <ChevronDown size={17} aria-hidden="true" />
                </button>
                <AnimatePresence initial={false}>
                  {openFaq === i && (
                    <motion.p
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    >
                      {item.answer}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </section>
        </div>

        {/* DESKTOP STICKY ENQUIRY PANEL */}
        <aside id="enquire" className="pd-aside">
          <div className="pd-enquiry-card">
            <div className="pd-enquiry-price">
              <small>ILLUSTRATIVE FROM</small>
              <strong>{formatINR(pkg.priceFromINR)} <span>/ person</span></strong>
            </div>
            <div className="pd-enquiry-quick">
              <Link to={`/plan-your-trip?destination=${encodeURIComponent(destination.id)}`} className="button button-gold">
                Customize journey <ArrowRight size={15} />
              </Link>
              <button type="button" className="button button-outline" onClick={handleDownloadPdf} disabled={downloadingPdf}>
                <Download size={14} aria-hidden="true" /> Sample PDF
              </button>
            </div>
            <div className="pd-enquiry-divider">
              <span>OR REQUEST A QUOTATION</span>
            </div>
            <EnquiryForm
              type="package"
              destination={destination.name}
              packageId={pkg.id}
              packageTitle={pkg.title}
              title={`Enquire about ${pkg.title}`}
              compact
            />
            <p className="pd-enquiry-trust">
              <ShieldCheck size={14} aria-hidden="true" />
              No payment required. Sample demonstration enquiry form.
            </p>
          </div>
        </aside>
      </div>

      {/* RELATED JOURNEYS */}
      {similar.length > 0 && (
        <section className="pd-related section-pad">
          <div className="section-heading-row">
            <div>
              <Eyebrow>IF THIS SPEAKS TO YOU</Eyebrow>
              <h2>More journeys <em>to consider.</em></h2>
              <p className="pkg-rec-note">Matched deterministically by overlapping travel style, region, comparable budget and trip length.</p>
            </div>
            <Link to="/packages" className="text-link">All {packages.length} journeys <ArrowRight size={15} /></Link>
          </div>
          <div className="pkg-rec-grid">
            {similar.map((item, idx) => (
              <PackageMarketplaceCard key={item.id} item={item} variant="related" index={idx} />
            ))}
          </div>
        </section>
      )}

      {/* MOBILE STICKY ACTION BAR */}
      <div className="pd-mobile-bar" role="region" aria-label="Quick journey actions">
        <div>
          <small>FROM</small>
          <strong>{formatINR(pkg.priceFromINR)}</strong>
        </div>
        <div className="pd-mobile-bar-btns">
          <button type="button" className="pd-mob-icon" onClick={() => wish.toggle(wishKey)} aria-label={isSaved ? 'Remove from saved' : 'Save journey'} aria-pressed={isSaved}>
            <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
          <button type="button" className="pd-mob-icon" onClick={handleDownloadPdf} aria-label="Download sample PDF" disabled={downloadingPdf}>
            <Download size={17} />
          </button>
          <a href="#enquire" className="button button-gold pd-mob-cta">Enquire</a>
        </div>
      </div>

      {/* FULLSCREEN LIGHTBOX */}
      {lightbox >= 0 && (
        <div ref={lightboxRef} className="lightbox" role="dialog" aria-modal="true" aria-label={`${pkg.title} photo gallery`}>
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
          <span>{String(lightbox + 1).padStart(2, '0')} / {countLabel} · {gallery[lightbox].alt}</span>
        </div>
      )}
    </div>
  );
}
