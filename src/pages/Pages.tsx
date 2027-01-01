import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, Clock3, Heart, MapPin, Plane, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import { articles, destinations, experienceCollections, formatINR, getDestination, getPackage, isRecommendedMonth, packages, travelStyles } from '../data/travel';
import type { TravelStyle } from '../types';
import { submitItinerary } from '../lib/api';
import type { EnquiryPayload } from '../lib/api';
import {
  EMAIL_REGEX,
  formatLocation,
  getCurrentMonthISO,
  isValidFutureMonth,
  isValidPhone,
  MONTHS,
  normalizeBudgetParam,
  normalizeDestinationKindParam,
  normalizeDestinationParam,
  normalizeDurationParam,
  normalizeMonthParam,
  normalizeRegionParam,
  normalizeSortParam,
  normalizeStyleParam,
  normalizeTypeParam,
  PLANNER_BUDGET_OPTIONS,
  PLANNER_DATE_FLEXIBILITY,
  PLANNER_DURATIONS,
  PLANNER_OCCASIONS,
  pluralize,
  safeDestinationHref,
  safeStyleHref,
} from '../lib/filters';
import { ButtonLink, DestinationCard, EmptyState, Eyebrow, Image, JournalCard, keepFocusInside, PackageCard, Reveal, SectionTitle, useSEO, useWishlist } from '../components/Shared';
import { Breadcrumb, FilterChip } from '../components/ui';
import { EnquiryForm } from '../components/EnquiryForm';

const ALL_STYLE_IDS = travelStyles.map((s) => s.id);
const PLANNER_MOODS = ['Relaxed', 'Romantic', 'Adventure', 'Luxury', 'Culture', 'Family', 'Wellness', 'Wildlife', 'Group'] as const;

function PageHero({ eyebrow, title, copy, image, small = false }: { eyebrow: string; title: ReactNode; copy?: string; image: string; small?: boolean }) {
  return (
    <section className={`page-hero ${small ? 'page-hero-small' : ''}`}>
      <Image src={image} alt="" loading="eager" />
      <div className="page-hero-shade" aria-hidden="true" />
      <div className="page-hero-content">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1>{title}</h1>
        {copy && <p>{copy}</p>}
      </div>
      <span className="page-hero-index" aria-hidden="true">AURELIA JOURNEYS</span>
    </section>
  );
}

export function DestinationsPage() {
  useSEO('Explore destinations', 'Find considered journeys across India and beyond. Explore the Aurelia Journeys destination collection.');
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const kind = normalizeDestinationKindParam(params.get('type'));
  const region = normalizeRegionParam(params.get('region'), destinations) || 'All regions';
  const style = normalizeStyleParam(params.get('style'), ALL_STYLE_IDS);
  const regions = ['All regions', ...Array.from(new Set(destinations.map((d) => d.region)))];

  const update = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'All destinations' || value === 'All regions') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace });
  };
  const reset = () => setParams({}, { replace: false });

  const filtered = useMemo(
    () =>
      destinations.filter(
        (d) =>
          (!query.trim() || `${d.name} ${d.country} ${d.region}`.toLowerCase().includes(query.trim().toLowerCase())) &&
          (kind === 'All destinations' || (kind === 'India' && d.domestic) || (kind === 'International' && !d.domestic)) &&
          (region === 'All regions' || region === d.region) &&
          (!style || d.styles.includes(style as TravelStyle)),
      ),
    [query, kind, region, style],
  );

  return (
    <>
      <PageHero
        eyebrow="A COLLECTION OF PLACES"
        title={<>Somewhere<br /><em>to begin.</em></>}
        copy="Places chosen for the way they make you feel, and the stories waiting to unfold."
        image="/images/destinations/italy.jpg"
      />
      <section className="listing-section section-pad">
        <div className="listing-toolbar">
          <label className="search-field">
            <span className="sr-only">Search destinations</span>
            <input placeholder="Search a place, country or region" value={query} onChange={(e) => update('q', e.target.value, true)} />
            <MapPin size={18} aria-hidden="true" />
          </label>
          <label className="select-control">
            <span className="sr-only">Domestic or international</span>
            <select value={kind} onChange={(e) => update('type', e.target.value)}>
              <option value="All destinations">All destinations</option>
              <option value="India">India</option>
              <option value="International">International</option>
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label className="select-control">
            <span className="sr-only">Region</span>
            <select value={region} onChange={(e) => update('region', e.target.value)}>
              {regions.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
          <label className="select-control">
            <span className="sr-only">Travel style</span>
            <select value={style} onChange={(e) => update('style', e.target.value)}>
              <option value="">All travel styles</option>
              {travelStyles.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
        </div>
        <p className="results-count" aria-live="polite">
          {filtered.length} {pluralize(filtered.length, 'place')} to explore <span>·</span> Curated for the curious
        </p>
        {(query.trim() || kind !== 'All destinations' || region !== 'All regions' || style) && (
          <div className="active-filter-chips" aria-label="Active destination filters">
            {query.trim() && <FilterChip label={`Search: ${query.trim()}`} onRemove={() => update('q', '', false)} />}
            {kind !== 'All destinations' && <FilterChip label={kind} onRemove={() => update('type', '', false)} />}
            {region !== 'All regions' && <FilterChip label={region} onRemove={() => update('region', '', false)} />}
            {style && <FilterChip label={style} onRemove={() => update('style', '', false)} />}
          </div>
        )}
        {filtered.length ? (
          <div className="destination-list-grid">
            {filtered.map((d, i) => <DestinationCard item={d} key={d.id} number={String(i + 1).padStart(2, '0')} />)}
          </div>
        ) : (
          <EmptyState title="No places match just yet." copy="Try a different region or travel style." reset={reset} />
        )}
      </section>
      <section className="feature-story-section">
        <div className="feature-story-image">
          <Image src="/images/destinations/kerala.jpg" alt="The waterways of Kerala" />
        </div>
        <div>
          <Eyebrow>A PLACE TO TRAVEL SLOWLY</Eyebrow>
          <h2>Follow the water<br />a little <em>further.</em></h2>
          <p>Kerala reveals itself in details: the tea gardens in the hills, a quiet canal at dusk, a table set with the day’s catch.</p>
          <ButtonLink to="/destinations/kerala" variant="dark">Discover Kerala</ButtonLink>
        </div>
      </section>
      <section className="dest-cta section-pad">
        <SectionTitle eyebrow="YOUR JOURNEY, YOUR WAY" title={<>A good trip begins<br /><em>with a conversation.</em></>} />
        <ButtonLink to="/plan-your-trip" variant="outline">Plan a bespoke journey</ButtonLink>
      </section>
    </>
  );
}

export function DestinationDetailPage() {
  const { slug = '' } = useParams();
  const d = getDestination(slug);
  useSEO(d ? `${d.name} journeys` : 'Destination not found', d?.intro || 'Explore Aurelia Journeys destinations.');
  const save = useWishlist();
  if (!d) return <NotFoundPage />;
  const related = packages.filter((p) => p.destinationId === d.id);
  const saved = save.has(`destination:${d.slug}`);
  const locationLabel = formatLocation(d.name, d.country);

  // Use geographically neutral / authentic companion frames instead of wrong-country photos
  const companion =
    d.id === 'maldives'
      ? ['/images/experiences/maldives-lagoon.jpg', '/images/experiences/beach-resort.jpg']
      : d.id === 'italy'
        ? ['/images/destinations/italy.jpg', '/images/experiences/amalfi-yacht.jpg']
        : d.domestic
          ? ['/images/experiences/boutique-hotel.jpg', '/images/experiences/cultural-walk.jpg']
          : ['/images/experiences/boutique-hotel.jpg', '/images/experiences/travel-journal.jpg'];
  const gallery = Array.from(new Set([d.image, ...companion]));

  return (
    <>
      <section className="destination-detail-hero">
        <Image src={d.image} alt={locationLabel} loading="eager" />
        <div className="detail-hero-shade" aria-hidden="true" />
        <div className="destination-detail-copy">
          <Breadcrumb light items={[{ label: 'Home', to: '/' }, { label: 'Destinations', to: '/destinations' }, { label: d.name }]} />
          <Link to="/destinations" className="back-link"><ArrowLeft size={15} /> All destinations</Link>
          <Eyebrow>{d.domestic ? d.region : `${d.country} · ${d.region}`}</Eyebrow>
          <h1>{d.name}<em>.</em></h1>
          <p>{d.tagline}</p>
          <button type="button" className={`button button-glass ${saved ? 'is-saved' : ''}`} onClick={() => save.toggle(`destination:${d.slug}`)}>
            <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
            {saved ? 'Saved to your collection' : 'Save this destination'}
          </button>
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
          <div className="destination-facts">
            <div><CalendarDays aria-hidden="true" /><small>BEST TIME TO VISIT</small><strong>{d.bestTime}</strong></div>
            <div><Clock3 aria-hidden="true" /><small>RECOMMENDED STAY</small><strong>{d.duration}</strong></div>
          </div>
        </div>
      </section>
      <section className="experience-notes section-pad">
        <SectionTitle eyebrow="THE MOMENTS THAT MATTER" title={<>A few things to<br /><em>look forward to.</em></>} />
        <div className="note-list">
          {d.experiences.map((x, i) => (
            <Reveal className="note-row" key={x}>
              <span>0{i + 1}</span>
              <h3>{x}</h3>
              <Link to={safeDestinationHref(d.id)} aria-label={`View ${d.name} journeys`}>
                <ArrowRight />
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="destination-gallery section-pad">
        <div className="destination-gallery-heading">
          <Eyebrow>A DIFFERENT POINT OF VIEW</Eyebrow>
          <h2>Look a little<br /><em>closer.</em></h2>
        </div>
        <div className="gallery-row">
          {gallery.map((image, i) => <Image key={image} src={image} alt={`${d.name} inspiration view ${i + 1}`} />)}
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
          <span>TRAVEL STYLES</span>
          {d.styles.map((x) => (
            <Link key={x} to={safeStyleHref(x, d.id)}>
              {x}
            </Link>
          ))}
        </div>
      </section>
      {related.length > 0 && (
        <section className="related-packages section-pad">
          <div className="section-heading-row">
            <SectionTitle eyebrow="CURATED FOR THIS PLACE" title={<>Journeys to<br /><em>{d.name}.</em></>} />
            <Link to={safeDestinationHref(d.id)} className="text-link">All {d.name} journeys <ArrowRight size={16} /></Link>
          </div>
          <div className="package-grid">
            {related.slice(0, 3).map((p, i) => <PackageCard item={p} index={i} key={p.id} />)}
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
    </>
  );
}

interface PackageFilterProps {
  values: {
    destination: string;
    region: string;
    type: string;
    style: string;
    budget: string;
    duration: string;
    month: string;
  };
  onChange: (key: string, value: string) => void;
  onReset: () => void;
  isOpen: boolean;
}

const regionsList = Array.from(new Set(destinations.map((d) => d.region)));

function PackageFilterControls({ values, onChange, onReset, isOpen }: PackageFilterProps) {
  return (
    <div className={`package-filters ${isOpen ? 'is-open' : ''}`}>
      <label>
        <span>DESTINATION</span>
        <select value={values.destination} onChange={(e) => onChange('destination', e.target.value)}>
          <option value="">All destinations</option>
          {destinations.map((d) => <option value={d.id} key={d.id}>{d.name}</option>)}
        </select>
      </label>
      <label>
        <span>REGION</span>
        <select value={values.region} onChange={(e) => onChange('region', e.target.value)}>
          <option value="">Any region</option>
          {regionsList.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </label>
      <label>
        <span>COUNTRY</span>
        <select value={values.type} onChange={(e) => onChange('type', e.target.value)}>
          <option value="">Domestic &amp; international</option>
          <option value="Domestic">Domestic</option>
          <option value="International">International</option>
        </select>
      </label>
      <label>
        <span>TRAVEL STYLE</span>
        <select value={values.style} onChange={(e) => onChange('style', e.target.value)}>
          <option value="">Any style</option>
          {travelStyles.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
        </select>
      </label>
      <label>
        <span>INDICATIVE BUDGET</span>
        <select value={values.budget} onChange={(e) => onChange('budget', e.target.value)}>
          <option value="">Any budget</option>
          <option value="under-100k">Under ₹1 lakh</option>
          <option value="100k-200k">₹1–2 lakh</option>
          <option value="over-200k">Over ₹2 lakh</option>
        </select>
      </label>
      <label>
        <span>DURATION</span>
        <select value={values.duration} onChange={(e) => onChange('duration', e.target.value)}>
          <option value="">Any length</option>
          <option value="short">1–5 days</option>
          <option value="week">6–8 days</option>
          <option value="long">9+ days</option>
        </select>
      </label>
      <label>
        <span>TRAVEL MONTH</span>
        <select value={values.month} onChange={(e) => onChange('month', e.target.value)}>
          <option value="">Any month</option>
          {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      <button type="button" className="filter-reset" onClick={onReset}>Reset</button>
    </div>
  );
}

export function PackagesPage() {
  useSEO('Curated journeys', 'Explore considered holidays, filter by destination, travel style, duration and indicative budget.');
  const [params, setParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);

  const rawQuery = params.get('q') || '';
  const destination = normalizeDestinationParam(params.get('destination'), destinations);
  const region = normalizeRegionParam(params.get('region'), destinations);
  const type = normalizeTypeParam(params.get('type'));
  const style = normalizeStyleParam(params.get('style'), ALL_STYLE_IDS);
  const budget = normalizeBudgetParam(params.get('budget'));
  const duration = normalizeDurationParam(params.get('duration'));
  const month = normalizeMonthParam(params.get('month'));
  const sort = normalizeSortParam(params.get('sort'));

  // Normalize non-canonical / case-mismatched / invalid URL params cleanly
  useEffect(() => {
    const canonical = new URLSearchParams();
    if (rawQuery.trim()) canonical.set('q', rawQuery);
    if (destination) canonical.set('destination', destination);
    if (region) canonical.set('region', region);
    if (type) canonical.set('type', type);
    if (style) canonical.set('style', style);
    if (budget) canonical.set('budget', budget);
    if (duration) canonical.set('duration', duration);
    if (month) canonical.set('month', month);
    if (sort !== 'recommended') canonical.set('sort', sort);
    if (canonical.toString() !== params.toString()) {
      setParams(canonical, { replace: true });
    }
  }, [rawQuery, destination, region, type, style, budget, duration, month, sort, params, setParams]);

  const update = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(params);
    if (value && !(key === 'sort' && value === 'recommended')) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace });
  };
  const reset = () => setParams({}, { replace: false });

  const filtered = useMemo(() => {
    let list = [...packages];
    const query = rawQuery.trim().toLowerCase();
    if (query) {
      list = list.filter((p) => {
        const destName = destinations.find((d) => d.id === p.destinationId)?.name || '';
        return `${p.title} ${destName} ${p.country} ${p.region} ${p.summary} ${p.highlights.join(' ')}`.toLowerCase().includes(query);
      });
    }
    if (destination) list = list.filter((p) => p.destinationId === destination);
    if (type) list = list.filter((p) => p.type === type);
    if (region) list = list.filter((p) => p.region === region);
    if (style) list = list.filter((p) => p.travelStyles.some((s) => s === style));
    if (budget === 'under-100k') list = list.filter((p) => p.priceFromINR < 100000);
    if (budget === '100k-200k') list = list.filter((p) => p.priceFromINR >= 100000 && p.priceFromINR <= 200000);
    if (budget === 'over-200k') list = list.filter((p) => p.priceFromINR > 200000);
    if (duration === 'short') list = list.filter((p) => p.durationDays <= 5);
    if (duration === 'week') list = list.filter((p) => p.durationDays >= 6 && p.durationDays <= 8);
    if (duration === 'long') list = list.filter((p) => p.durationDays >= 9);
    if (month) {
      list = list.filter((p) => {
        const bestTime = destinations.find((d) => d.id === p.destinationId)?.bestTime || '';
        return isRecommendedMonth(bestTime, month);
      });
    }
    if (sort === 'low') list.sort((a, b) => a.priceFromINR - b.priceFromINR);
    if (sort === 'high') list.sort((a, b) => b.priceFromINR - a.priceFromINR);
    if (sort === 'duration') list.sort((a, b) => a.durationDays - b.durationDays);
    if (sort === 'alpha') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'recommended') list.sort((a, b) => Number(b.featured) - Number(a.featured));
    return list;
  }, [rawQuery, destination, type, region, style, budget, duration, month, sort]);

  return (
    <>
      <PageHero
        eyebrow="THE AURELIA COLLECTION"
        title={<>Journeys with<br /><em>meaning.</em></>}
        copy="Thoughtful starting points, made personal with a few good questions and a little imagination."
        image="/images/hero/maldives-overwater.jpg"
      />
      <section className="package-listing section-pad">
        <div className="package-filter-top">
          <div>
            <Eyebrow>FIND YOUR WAY</Eyebrow>
            <h2>Explore our<br /><em>journeys.</em></h2>
          </div>
          <div className="package-search">
            <label htmlFor="packages-search-input" className="sr-only">Search journeys</label>
            <input
              id="packages-search-input"
              placeholder="Search a destination or experience"
              value={rawQuery}
              onChange={(e) => update('q', e.target.value, true)}
            />
            <span className="package-search-icon" aria-hidden="true"><ArrowRight /></span>
          </div>
        </div>
        <button type="button" className="mobile-filter-toggle" aria-expanded={mobileFilters} onClick={() => setMobileFilters((v) => !v)}>
          {mobileFilters ? 'Close filters' : 'Filter journeys'} <ChevronDown size={16} aria-hidden="true" />
        </button>
        <PackageFilterControls
          values={{ destination, region, type, style, budget, duration, month }}
          onChange={(k, v) => update(k, v, false)}
          onReset={reset}
          isOpen={mobileFilters}
        />
        {(rawQuery.trim() || destination || region || type || style || budget || duration || month) && (
          <div className="active-filter-chips" aria-label="Active journey filters">
            {rawQuery.trim() && <FilterChip label={`Search: ${rawQuery.trim()}`} onRemove={() => update('q', '', false)} />}
            {destination && <FilterChip label={destinations.find((d) => d.id === destination)?.name || destination} onRemove={() => update('destination', '', false)} />}
            {region && <FilterChip label={region} onRemove={() => update('region', '', false)} />}
            {type && <FilterChip label={type} onRemove={() => update('type', '', false)} />}
            {style && <FilterChip label={style} onRemove={() => update('style', '', false)} />}
            {budget && <FilterChip label={budget === 'under-100k' ? 'Under ₹1 lakh' : budget === '100k-200k' ? '₹1–2 lakh' : 'Over ₹2 lakh'} onRemove={() => update('budget', '', false)} />}
            {duration && <FilterChip label={duration === 'short' ? '1–5 days' : duration === 'week' ? '6–8 days' : '9+ days'} onRemove={() => update('duration', '', false)} />}
            {month && <FilterChip label={month} onRemove={() => update('month', '', false)} />}
          </div>
        )}
        <div className="package-results-top">
          <p className="results-count" aria-live="polite">
            {filtered.length} thoughtfully planned {pluralize(filtered.length, 'journey')}
          </p>
          <label className="sort-select">
            <span>Sort by</span>
            <select value={sort} onChange={(e) => update('sort', e.target.value, false)}>
              <option value="recommended">Recommended</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="duration">Duration</option>
              <option value="alpha">Alphabetical</option>
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
        </div>
        {filtered.length ? (
          <div className="package-grid">
            {filtered.map((p, i) => <PackageCard item={p} index={i} key={p.id} />)}
          </div>
        ) : (
          <EmptyState title="No journeys found just yet." copy="Try broadening your filters or choose another month." reset={reset} />
        )}
        <p className="pricing-note"><i /> All prices are illustrative starting estimates. Sample itinerary and indicative pricing; final quotation subject to availability.</p>
      </section>
    </>
  );
}

function ItineraryList({ items }: { items: (typeof packages)[number]['dayWiseItinerary'] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="itinerary-list">
      {items.map((item, i) => (
        <div className={`itinerary-day ${open === i ? 'is-open' : ''}`} key={item.day}>
          <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            <span className="day-count">DAY {String(item.day).padStart(2, '0')}</span>
            <span className="day-title">{item.title}</span>
            <span className="day-plus" aria-hidden="true"><ChevronDown size={18} /></span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div className="day-details" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24 }}>
                <p>{item.description}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

export function PackageDetailPage() {
  const { slug = '' } = useParams();
  const p = getPackage(slug);
  useSEO(p?.title || 'Journey not found', p?.summary || 'Explore Aurelia Journeys curated travel experiences.');
  const [lightbox, setLightbox] = useState(-1);
  const [faq, setFaq] = useState<number | null>(0);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const wishlist = useWishlist();
  const galleryLength = p?.gallery.length || 1;

  useEffect(() => {
    if (lightbox < 0) return;
    const previous = document.body.style.overflow;
    const returnFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    lightboxRef.current?.querySelector<HTMLElement>('.lightbox-close')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(-1);
      else if (e.key === 'ArrowRight') setLightbox((idx) => (idx + 1) % galleryLength);
      else if (e.key === 'ArrowLeft') setLightbox((idx) => (idx - 1 + galleryLength) % galleryLength);
      else keepFocusInside(e, lightboxRef.current);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
      returnFocus?.focus();
    };
  }, [lightbox, galleryLength]);

  if (!p) return <NotFoundPage />;
  const destination = getDestination(p.destinationId)!;
  const locationLabel = formatLocation(destination.name, destination.country);
  const similar = packages.filter((x) => x.id !== p.id && (x.travelStyles.some((s) => p.travelStyles.includes(s)) || x.destinationId === p.destinationId)).slice(0, 3);
  const countLabel = String(p.gallery.length).padStart(2, '0');

  return (
    <>
      <section className="package-detail-hero">
        <button type="button" className="detail-hero-image-button" onClick={() => setLightbox(0)} aria-label="Open photo gallery">
          <Image src={p.heroImage} alt={`${p.title} in ${destination.name}`} loading="eager" />
          <span className="gallery-hint">VIEW PHOTOGRAPHS <span>01 / {countLabel}</span></span>
        </button>
        <div className="package-detail-overlay" aria-hidden="true" />
        <div className="package-detail-title">
          <Breadcrumb light items={[{ label: 'Home', to: '/' }, { label: 'Journeys', to: '/packages' }, { label: p.title }]} />
          <Link to="/packages" className="back-link"><ArrowLeft size={15} /> All journeys</Link>
          <Eyebrow>{p.type} · {p.category} JOURNEY</Eyebrow>
          <h1>{p.title}</h1>
          <p><MapPin size={15} aria-hidden="true" />{locationLabel}</p>
        </div>
        <div className="detail-price-hero">
          <span>ILLUSTRATIVE FROM</span>
          <strong>{formatINR(p.priceFromINR)}</strong>
          <small>per person · sample estimate</small>
        </div>
      </section>
      <div className="package-detail-layout">
        <div className="package-detail-main">
          <div className="package-quickfacts">
            <span><Clock3 aria-hidden="true" />{p.durationDays} days / {p.durationNights} nights</span>
            <span><Users aria-hidden="true" />Flexible for your group</span>
            <span><Plane aria-hidden="true" />{p.flightIncluded ? 'Flights included' : 'Flights not included'}</span>
          </div>
          <div className="package-summary-block">
            <Eyebrow>A JOURNEY, BEAUTIFULLY CONSIDERED</Eyebrow>
            <p>{p.summary}</p>
            <button type="button" className={`text-link save-inline ${wishlist.has(`package:${p.slug}`) ? 'is-saved' : ''}`} onClick={() => wishlist.toggle(`package:${p.slug}`)}>
              <Heart size={16} fill={wishlist.has(`package:${p.slug}`) ? 'currentColor' : 'none'} />
              {wishlist.has(`package:${p.slug}`) ? 'Saved to your collection' : 'Save this journey'}
            </button>
          </div>
          <nav className="package-anchor-nav" aria-label="Package details">
            <a href="#highlights">Highlights</a>
            <a href="#itinerary">Itinerary</a>
            <a href="#included">Inclusions</a>
            <a href="#faq">FAQs</a>
          </nav>
          <section id="highlights" className="package-detail-section">
            <Eyebrow>THE HIGHLIGHTS</Eyebrow>
            <h2>Small moments.<br /><em>Lasting memories.</em></h2>
            <div className="highlight-list">
              {p.highlights.map((x, i) => <div key={x}><span>0{i + 1}</span><strong>{x}</strong><Check size={16} aria-hidden="true" /></div>)}
            </div>
          </section>
          <section id="itinerary" className="package-detail-section itinerary-section">
            <Eyebrow>THE JOURNEY, DAY BY DAY</Eyebrow>
            <h2>Leave room<br /><em>for wonder.</em></h2>
            <p className="section-description">A sample itinerary to make your own. We can adapt the pace around your dates and interests.</p>
            <ItineraryList items={p.dayWiseItinerary} />
          </section>
          <section id="included" className="package-detail-section included-section">
            <Eyebrow>THE DETAILS, TAKEN CARE OF</Eyebrow>
            <h2>What’s part<br /><em>of the journey.</em></h2>
            <div className="included-grid">
              <div>
                <h3>Included</h3>
                {p.inclusions.map((x) => <p key={x}><Check size={15} aria-hidden="true" />{x}</p>)}
              </div>
              <div>
                <h3>Not included</h3>
                {p.exclusions.map((x) => <p key={x}><X size={15} aria-hidden="true" />{x}</p>)}
              </div>
            </div>
            <div className="travel-info">
              <div><small>STAY</small><strong>{p.hotelCategory}</strong></div>
              <div><small>TRANSFERS</small><strong>{p.transferIncluded ? 'Private transfers included' : 'Not included'}</strong></div>
              <div><small>MEALS</small><strong>{p.mealsIncluded}</strong></div>
              <div><small>VISA NOTES</small><strong>{p.visaInformation}</strong></div>
            </div>
          </section>
          <section id="faq" className="package-detail-section faq-section">
            <Eyebrow>A FEW GOOD QUESTIONS</Eyebrow>
            <h2>Before you<br /><em>set off.</em></h2>
            {p.faq.map((item, i) => (
              <div className="faq-item" key={item.question}>
                <button type="button" onClick={() => setFaq(faq === i ? null : i)} aria-expanded={faq === i}>
                  <span>{item.question}</span>
                  <ChevronDown size={17} aria-hidden="true" />
                </button>
                <AnimatePresence>
                  {faq === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>{item.answer}</motion.p>}
                </AnimatePresence>
              </div>
            ))}
            <p className="sample-disclosure">Sample itinerary and indicative pricing. Final quotation subject to availability.</p>
          </section>
        </div>
        <aside className="package-enquiry-aside">
          <div className="enquiry-sticky-card">
            <Eyebrow>LET’S TALK ABOUT IT</Eyebrow>
            <h2>Your journey,<br /><em>your way.</em></h2>
            <p>Share a few details and we’ll help shape this itinerary around you.</p>
            <EnquiryForm type="package" destination={destination.name} packageId={p.id} title="Tell us about your journey" compact />
          </div>
        </aside>
      </div>
      {similar.length > 0 && (
        <section className="related-packages section-pad">
          <div className="section-heading-row">
            <SectionTitle eyebrow="IF THIS SPEAKS TO YOU" title={<>More journeys<br /><em>to consider.</em></>} />
            <Link to="/packages" className="text-link">Explore collection <ArrowRight size={16} /></Link>
          </div>
          <div className="package-grid">
            {similar.map((x, i) => <PackageCard item={x} index={i} key={x.id} />)}
          </div>
        </section>
      )}
      {lightbox >= 0 && (
        <div ref={lightboxRef} className="lightbox" role="dialog" aria-modal="true" aria-label="Journey photo gallery">
          <button type="button" className="lightbox-close" onClick={() => setLightbox(-1)} aria-label="Close gallery"><X /></button>
          {p.gallery.length > 1 && (
            <button type="button" className="lightbox-prev" onClick={() => setLightbox((lightbox - 1 + p.gallery.length) % p.gallery.length)} aria-label="Previous photo">
              <ArrowLeft />
            </button>
          )}
          <Image src={p.gallery[lightbox]} alt={`${p.title} photograph ${lightbox + 1}`} loading="eager" />
          {p.gallery.length > 1 && (
            <button type="button" className="lightbox-next" onClick={() => setLightbox((lightbox + 1) % p.gallery.length)} aria-label="Next photo">
              <ArrowRight />
            </button>
          )}
          <span>{String(lightbox + 1).padStart(2, '0')} / {countLabel} · {p.title}</span>
        </div>
      )}
    </>
  );
}

type PlannerData = {
  destinations: string[];
  month: string;
  dateFlexibility: string;
  travelDuration: string;
  adults: number;
  children: number;
  occasion: string;
  departureCity: string;
  styles: string[];
  budget: string;
  notes: string;
  fullName: string;
  phone: string;
  email: string;
  whatsapp: boolean;
  consent: boolean;
};

type PlannerDraftEnvelope = { step: number; data: PlannerData };

const plannerInitial: PlannerData = {
  destinations: [],
  month: '',
  dateFlexibility: 'Flexible by a few days',
  travelDuration: '',
  adults: 2,
  children: 0,
  occasion: '',
  departureCity: '',
  styles: [],
  budget: '',
  notes: '',
  fullName: '',
  phone: '',
  email: '',
  whatsapp: false,
  consent: false,
};

const validDestNames = new Set(destinations.map((d) => d.name));
const validMoodSet = new Set<string>(PLANNER_MOODS);
const validBudgetSet = new Set<string>(PLANNER_BUDGET_OPTIONS);
const validFlexSet = new Set<string>(PLANNER_DATE_FLEXIBILITY);
const validDurationSet = new Set<string>(PLANNER_DURATIONS);
const validOccasionSet = new Set<string>(PLANNER_OCCASIONS);

function sanitizePlannerDraft(raw: unknown): PlannerDraftEnvelope {
  if (!raw || typeof raw !== 'object') return { step: 0, data: plannerInitial };
  const obj = raw as Record<string, unknown>;
  const source = obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : obj;
  const rawStep = typeof obj.step === 'number' && Number.isInteger(obj.step) ? Math.min(7, Math.max(0, obj.step)) : 0;

  const dests = Array.isArray(source.destinations)
    ? Array.from(new Set(source.destinations.filter((x): x is string => typeof x === 'string' && validDestNames.has(x))))
    : [];
  const styles = Array.isArray(source.styles)
    ? Array.from(new Set(source.styles.filter((x): x is string => typeof x === 'string' && validMoodSet.has(x))))
    : [];
  const adults = typeof source.adults === 'number' && Number.isInteger(source.adults) ? Math.min(20, Math.max(1, source.adults)) : 2;
  const children = typeof source.children === 'number' && Number.isInteger(source.children) ? Math.min(20, Math.max(0, source.children)) : 0;
  const month = typeof source.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(source.month) ? source.month : '';
  const str = (key: string, max: number) => (typeof source[key] === 'string' ? (source[key] as string).slice(0, max) : '');

  return {
    step: rawStep,
    data: {
      destinations: dests,
      month,
      dateFlexibility: typeof source.dateFlexibility === 'string' && validFlexSet.has(source.dateFlexibility) ? source.dateFlexibility : plannerInitial.dateFlexibility,
      travelDuration: typeof source.travelDuration === 'string' && validDurationSet.has(source.travelDuration) ? source.travelDuration : '',
      adults,
      children,
      occasion: typeof source.occasion === 'string' && validOccasionSet.has(source.occasion) ? source.occasion : '',
      departureCity: str('departureCity', 100),
      styles,
      budget: typeof source.budget === 'string' && validBudgetSet.has(source.budget) ? source.budget : '',
      notes: str('notes', 3000),
      fullName: str('fullName', 100),
      phone: str('phone', 24),
      email: str('email', 254),
      whatsapp: Boolean(source.whatsapp),
      consent: Boolean(source.consent),
    },
  };
}

function loadPlannerDraft(): PlannerDraftEnvelope {
  try {
    const raw = localStorage.getItem('aurelia-trip-draft');
    if (!raw) return { step: 0, data: plannerInitial };
    return sanitizePlannerDraft(JSON.parse(raw));
  } catch {
    try {
      localStorage.removeItem('aurelia-trip-draft');
    } catch {
      // Ignore storage error
    }
    return { step: 0, data: plannerInitial };
  }
}

export function PlannerPage() {
  useSEO('Design your journey', 'Tell us what inspires you and start a thoughtful bespoke itinerary with Aurelia Journeys.');
  const [params] = useSearchParams();
  const minMonth = getCurrentMonthISO();
  const initialDraft = useMemo(() => {
    const loaded = loadPlannerDraft();
    const qDest = normalizeDestinationParam(params.get('destination'), destinations);
    if (qDest) {
      const destObj = destinations.find((d) => d.id === qDest);
      if (destObj && !loaded.data.destinations.includes(destObj.name)) {
        return { step: 0, data: { ...loaded.data, destinations: [...loaded.data.destinations, destObj.name] } };
      }
    }
    return loaded;
    // Read once on mount so query param pre-selection works without overriding user toggles
  }, []);

  const [step, setStep] = useState<number>(initialDraft.step);
  const [maxReachedStep, setMaxReachedStep] = useState<number>(initialDraft.step);
  const [data, setData] = useState<PlannerData>(initialDraft.data);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [sending, setSending] = useState(false);
  const submittingRef = useRef(false);
  const cardRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (result) return;
    try {
      localStorage.setItem('aurelia-trip-draft', JSON.stringify({ step, data }));
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }, [step, data, result]);

  useEffect(() => {
    setMaxReachedStep((prev) => Math.max(prev, step));
  }, [step]);

  const scrollCardTop = () => {
    if (cardRef.current) {
      const top = cardRef.current.getBoundingClientRect().top + window.scrollY - 96;
      if (window.scrollY > top + 40) window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const goToStep = (nextStep: number) => {
    setError('');
    setStep(nextStep);
    scrollCardTop();
  };

  const change = <K extends keyof PlannerData>(key: K, value: PlannerData[K]) => {
    setError('');
    setData((d) => ({ ...d, [key]: value }));
  };

  const toggleArray = (key: 'destinations' | 'styles', value: string) => {
    setError('');
    setData((d) => ({
      ...d,
      [key]: d[key].includes(value) ? d[key].filter((x) => x !== value) : [...d[key], value],
    }));
  };

  const next = () => {
    setError('');
    if (step === 0 && !data.destinations.length) return setError('Choose at least one destination to continue.');
    if (step === 1) {
      if (!data.month) return setError('Choose an approximate travel month to continue.');
      if (!isValidFutureMonth(data.month)) return setError(`Please choose ${minMonth} or a future travel month (within 5 years).`);
    }
    if (step === 2) {
      if (data.adults < 1 || data.adults > 20 || data.children < 0 || data.children > 20) return setError('Please select a valid number of travellers.');
      if (!data.departureCity.trim()) return setError('Add the number of adults and your departure city.');
    }
    if (step === 4 && (!data.budget || !validBudgetSet.has(data.budget))) return setError('Choose a budget range to continue.');
    if (step === 5 && data.notes.length > 3000) return setError('Notes must be 3,000 characters or fewer.');
    if (step === 6) {
      const cleanName = data.fullName.trim();
      const cleanEmail = data.email.trim();
      const cleanPhone = data.phone.trim();
      if (cleanName.length < 2 || cleanName.length > 100) return setError('Please enter your name (2–100 characters).');
      if (!isValidPhone(cleanPhone)) return setError('Please enter a valid international phone number (7–15 digits).');
      if (!EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 254) return setError('Please enter a valid email address.');
      if (!data.consent) return setError('Please agree to the privacy note to continue.');
    }
    goToStep(Math.min(7, step + 1));
  };

  const back = () => goToStep(Math.max(0, step - 1));

  async function submit() {
    if (submittingRef.current) return;
    if (!data.destinations.length) return goToStep(0);
    if (!isValidFutureMonth(data.month)) {
      setStep(1);
      return setError(`Please choose ${minMonth} or a future travel month.`);
    }
    if (!data.consent || data.fullName.trim().length < 2 || !EMAIL_REGEX.test(data.email.trim()) || !isValidPhone(data.phone.trim())) {
      setStep(6);
      return setError('Please review your contact details and consent before sending.');
    }

    submittingRef.current = true;
    setError('');
    setSending(true);
    try {
      const budgets: Record<string, [number, number]> = {
        'Under ₹75,000': [0, 75000],
        '₹75,000 – ₹1.5 lakh': [75000, 150000],
        '₹1.5 – ₹3 lakh': [150000, 300000],
        '₹3 – ₹5 lakh': [300000, 500000],
        '₹5 lakh +': [500000, 0],
      };
      const [budgetMin, budgetMax] = budgets[data.budget] || [0, 0];
      const payload: EnquiryPayload = {
        type: 'itinerary',
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        destination: data.destinations.join(', '),
        departureCity: data.departureCity.trim(),
        travelDate: data.month,
        adults: data.adults,
        children: data.children,
        budgetMin: budgetMin || undefined,
        budgetMax: budgetMax || undefined,
        travelStyle: data.styles.join(', '),
        message: `Occasion: ${data.occasion || 'Just because'}\nFlexibility: ${data.dateFlexibility}\nDuration: ${data.travelDuration || 'Flexible'}\nBudget: ${data.budget}\nDream notes: ${data.notes.trim()}`,
        contactPreference: data.whatsapp ? 'WhatsApp' : 'Email',
        consentGiven: true,
      };
      const saved = await submitItinerary(payload, {
        destinations: data.destinations,
        dateFlexibility: data.dateFlexibility,
        travelDuration: data.travelDuration,
        preferences: data.styles,
        specialOccasion: data.occasion,
        requirements: data.notes.trim(),
      });
      setResult(saved.referenceNumber);
      try {
        localStorage.removeItem('aurelia-trip-draft');
      } catch {
        // Ignore storage error
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'We could not save your request. Please try again.');
    } finally {
      setSending(false);
      submittingRef.current = false;
    }
  }

  const steps = ['Where?', 'When?', 'Who?', 'How?', 'Budget', 'Your dream', 'Contact', 'Review'];
  const reviewRows: [string, string, number][] = [
    ['DESTINATIONS', data.destinations.join(', ') || '—', 0],
    ['WHEN', `${data.month || '—'} · ${data.dateFlexibility}${data.travelDuration ? ` · ${data.travelDuration}` : ''}`, 1],
    ['WHO', `${data.adults} ${pluralize(data.adults, 'adult')}, ${data.children} ${pluralize(data.children, 'child', 'children')} · ${data.departureCity.trim() || 'Departure city not set'}`, 2],
    ['OCCASION', data.occasion || 'Just because', 2],
    ['TRAVEL STYLE', data.styles.join(', ') || 'Open to ideas', 3],
    ['BUDGET', data.budget || '—', 4],
    ['YOUR NOTES', data.notes.trim() || 'No additional notes', 5],
    ['CONTACT', `${data.fullName.trim()} · ${data.email.trim()} · ${data.phone.trim()}`, 6],
  ];

  return (
    <div className="planner-page">
      <div className="planner-top">
        <Link to="/" className="back-link"><ArrowLeft size={15} /> Back to Aurelia</Link>
        <Eyebrow>THE AURELIA JOURNEY PLANNER</Eyebrow>
        <h1>Let’s create<br /><em>something extraordinary.</em></h1>
        <p>A few thoughtful questions are all we need to find a beautiful beginning.</p>
      </div>
      {result ? (
        <section className="planner-success" role="status" aria-live="polite">
          <span className="success-icon" aria-hidden="true"><Check /></span>
          <Eyebrow>YOUR ENQUIRY HAS BEEN RECEIVED</Eyebrow>
          <h2>Something lovely<br /><em>is taking shape.</em></h2>
          <p>Your trip request is saved. Reference <strong>{result}</strong>. This is a demonstration enquiry; no booking has been made.</p>
          <div className="planner-success-actions">
            <ButtonLink to="/packages" variant="dark">Explore journeys</ButtonLink>
            <button type="button" className="text-link" onClick={() => navigate('/')}>Return home <ArrowRight size={15} /></button>
          </div>
        </section>
      ) : (
        <div className="planner-layout">
          <aside className="planner-progress" aria-label="Planner steps">
            <span className="eyebrow">YOUR PLANNING JOURNEY</span>
            <div className="progress-line" aria-hidden="true"><i style={{ height: `${((step + 1) / 8) * 100}%` }} /></div>
            <ol>
              {steps.map((name, i) => (
                <li key={name} className={i === step ? 'current' : i < step ? 'complete' : i <= maxReachedStep ? 'complete' : ''}>
                  <button type="button" onClick={() => i <= maxReachedStep && goToStep(i)} disabled={i > maxReachedStep} aria-current={i === step ? 'step' : undefined}>
                    <span>{i < step ? <Check size={13} aria-hidden="true" /> : `0${i + 1}`}</span>
                    {name}
                  </button>
                </li>
              ))}
            </ol>
            <div className="planner-help">
              <Sparkles size={17} aria-hidden="true" />
              <p>Your answers stay saved on this device until you send your request.</p>
            </div>
          </aside>
          <section className="planner-card" ref={cardRef}>
            <div className="planner-card-top">
              <span>STEP 0{step + 1} <i>OF</i> 08</span>
              <span className="progress-mobile">{steps[step]}</span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={step} className="planner-step" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.18 }}>
                {step === 0 && (
                  <>
                    <Eyebrow>FIRST, THE PLACE</Eyebrow>
                    <h2>Where are you<br /><em>dreaming of?</em></h2>
                    <p>Choose one or a few destinations. You can always change your mind.</p>
                    <div className="planner-choice-grid destination-choice-grid">
                      {destinations.map((d) => (
                        <button
                          type="button"
                          key={d.id}
                          aria-pressed={data.destinations.includes(d.name)}
                          className={`planner-choice destination-choice ${data.destinations.includes(d.name) ? 'selected' : ''}`}
                          onClick={() => toggleArray('destinations', d.name)}
                        >
                          <Image src={d.image} alt="" />
                          <span>{d.name}</span>
                          {data.destinations.includes(d.name) && <Check size={15} aria-hidden="true" />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {step === 1 && (
                  <>
                    <Eyebrow>THE BEST TIME, FOR YOU</Eyebrow>
                    <h2>When shall we<br /><em>set off?</em></h2>
                    <p>An approximate current or future month is a lovely place to start.</p>
                    <div className="planner-input-row">
                      <label className="form-field">
                        Approximate month
                        <input type="month" min={minMonth} value={data.month} onChange={(e) => change('month', e.target.value)} />
                      </label>
                      <label className="form-field">
                        Date flexibility
                        <select value={data.dateFlexibility} onChange={(e) => change('dateFlexibility', e.target.value)}>
                          {PLANNER_DATE_FLEXIBILITY.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      </label>
                      <label className="form-field">
                        Trip duration
                        <select value={data.travelDuration} onChange={(e) => change('travelDuration', e.target.value)}>
                          <option value="">Not sure yet</option>
                          <option value="Long weekend · 3–4 days">Long weekend · 3–4 days</option>
                          <option value="About a week · 5–8 days">About a week · 5–8 days</option>
                          <option value="Ten days or more">Ten days or more</option>
                        </select>
                      </label>
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <Eyebrow>WHO IS COMING ALONG?</Eyebrow>
                    <h2>Good company<br /><em>makes a journey.</em></h2>
                    <p>Tell us who we’re planning for, and where you’ll begin.</p>
                    <div className="planner-input-row">
                      <label className="form-field">
                        Adults
                        <select value={data.adults} onChange={(e) => change('adults', Number(e.target.value))}>
                          {Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                        </select>
                      </label>
                      <label className="form-field">
                        Children
                        <select value={data.children} onChange={(e) => change('children', Number(e.target.value))}>
                          {Array.from({ length: 7 }, (_, i) => <option value={i} key={i}>{i}</option>)}
                        </select>
                      </label>
                      <label className="form-field">
                        Departure city
                        <input maxLength={100} placeholder="e.g. Mumbai" value={data.departureCity} onChange={(e) => change('departureCity', e.target.value)} />
                      </label>
                      <label className="form-field">
                        Travel occasion
                        <select value={data.occasion} onChange={(e) => change('occasion', e.target.value)}>
                          <option value="">Just because</option>
                          {PLANNER_OCCASIONS.filter(Boolean).map((occ) => <option key={occ} value={occ}>{occ}</option>)}
                        </select>
                      </label>
                    </div>
                  </>
                )}
                {step === 3 && (
                  <>
                    <Eyebrow>THE FEEL OF THE JOURNEY</Eyebrow>
                    <h2>How do you like<br /><em>to travel?</em></h2>
                    <p>Choose every mood that feels like you.</p>
                    <div className="planner-style-grid">
                      {PLANNER_MOODS.map((style) => (
                        <button type="button" key={style} aria-pressed={data.styles.includes(style)} onClick={() => toggleArray('styles', style)} className={data.styles.includes(style) ? 'selected' : ''}>
                          <span>{style}</span>
                          <i aria-hidden="true">{data.styles.includes(style) && <Check size={16} />}</i>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {step === 4 && (
                  <>
                    <Eyebrow>THOUGHTFUL PLANNING</Eyebrow>
                    <h2>What feels<br /><em>comfortable?</em></h2>
                    <p>A per-person estimate helps us focus on the right places and stays.</p>
                    <div className="planner-budget-grid">
                      {PLANNER_BUDGET_OPTIONS.map((budget, i) => (
                        <button type="button" aria-pressed={data.budget === budget} className={data.budget === budget ? 'selected' : ''} key={budget} onClick={() => change('budget', budget)}>
                          <span>0{i + 1}</span>
                          <strong>{budget}</strong>
                          {data.budget === budget && <Check size={17} aria-hidden="true" />}
                        </button>
                      ))}
                    </div>
                    <small className="demo-note">An indicative starting range only. Final pricing depends on dates, choices and availability.</small>
                  </>
                )}
                {step === 5 && (
                  <>
                    <Eyebrow>MAKE IT YOURS</Eyebrow>
                    <h2>Tell us about<br /><em>your dream.</em></h2>
                    <p>What would make this trip feel unmistakably yours? A favourite kind of stay, a must-see, or simply a feeling.</p>
                    <label className="form-field planner-notes">
                      Your notes
                      <textarea rows={6} maxLength={3000} value={data.notes} onChange={(e) => change('notes', e.target.value)} placeholder="We love early mornings, quiet boutique hotels and trying the local food…" />
                    </label>
                    <small className="demo-note">A little context helps us shape a more personal first idea.</small>
                  </>
                )}
                {step === 6 && (
                  <>
                    <Eyebrow>LET’S STAY IN TOUCH</Eyebrow>
                    <h2>Who should we<br /><em>write back to?</em></h2>
                    <p>Your details are used only to respond to this trip enquiry.</p>
                    <div className="planner-input-row">
                      <label className="form-field">
                        Your name
                        <input autoComplete="name" maxLength={100} value={data.fullName} onChange={(e) => change('fullName', e.target.value)} placeholder="Full name" />
                      </label>
                      <label className="form-field">
                        Phone number
                        <input type="tel" autoComplete="tel" maxLength={24} value={data.phone} onChange={(e) => change('phone', e.target.value)} placeholder="+91 98765 43210" />
                      </label>
                      <label className="form-field full">
                        Email address
                        <input type="email" autoComplete="email" maxLength={254} value={data.email} onChange={(e) => change('email', e.target.value)} placeholder="you@example.com" />
                      </label>
                    </div>
                    <label className="planner-whatsapp">
                      <input type="checkbox" checked={data.whatsapp} onChange={(e) => change('whatsapp', e.target.checked)} /> I’m happy to be contacted via WhatsApp
                    </label>
                    <label className="consent-check">
                      <input type="checkbox" checked={data.consent} onChange={(e) => change('consent', e.target.checked)} />
                      <span>
                        I agree to Aurelia Journeys using these details to respond to my enquiry per the{' '}
                        <Link to="/privacy" className="inline-doc-link">privacy note</Link>. This is a demonstration request.
                      </span>
                    </label>
                  </>
                )}
                {step === 7 && (
                  <>
                    <Eyebrow>YOUR FIRST IDEA, AT A GLANCE</Eyebrow>
                    <h2>A journey that<br /><em>sounds like you.</em></h2>
                    <p>Review your details before sending. You can go back and change anything.</p>
                    <div className="planner-review">
                      {reviewRows.map(([label, value, targetStep]) => (
                        <div key={label}>
                          <span>{label}</span>
                          <strong>{value}</strong>
                          <button type="button" onClick={() => goToStep(targetStep)}>Edit</button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
            {error && <p className="api-error planner-error" role="alert">{error}</p>}
            <div className="planner-controls">
              {step > 0 ? (
                <button type="button" className="planner-back" onClick={back}>
                  <ArrowLeft size={16} /> Previous
                </button>
              ) : <span />}
              {step < 7 ? (
                <button type="button" className="button button-dark" onClick={next}>
                  Continue <ArrowRight size={16} />
                </button>
              ) : (
                <button type="button" className="button button-dark" onClick={submit} disabled={sending}>
                  {sending ? 'Saving your request…' : 'Send my enquiry'} <ArrowRight size={16} />
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export function ExperiencesPage() {
  useSEO('Travel experiences', 'Choose a travel style and explore thoughtfully curated journeys.');
  const [params, setParams] = useSearchParams();
  const style = normalizeStyleParam(params.get('style'), ALL_STYLE_IDS);
  const selected = experienceCollections.find((x) => x.id === style);
  const matching = selected ? packages.filter((p) => p.travelStyles.includes(selected.id)) : [];
  return (
    <>
      <PageHero eyebrow="WAYS TO SEE THE WORLD" title={<>Choose your<br /><em>own rhythm.</em></>} copy="Begin with how you want to feel. We’ll find the places and experiences to match." image="/images/experiences/amalfi-yacht.jpg" />
      <section className="experiences-page section-pad">
        <SectionTitle eyebrow="EIGHT WAYS TO BEGIN" title={<>Travel, on your<br /><em>own terms.</em></>} copy="Every collection is a starting point, not a formula." />
        <div className="experiences-grid">
          {experienceCollections.map((x, i) => (
            <Link to={`/experiences?style=${encodeURIComponent(x.id)}`} key={x.id} className={`experience-tile ${style === x.id ? 'active' : ''}`}>
              <Image src={x.image} alt="" />
              <span className="image-shade" aria-hidden="true" />
              <div>
                <small>0{i + 1} · AURELIA COLLECTION</small>
                <h3>{x.title}</h3>
                <p>{x.description}</p>
                <span className="experience-arrow" aria-hidden="true"><ArrowRight size={18} /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      {selected && (
        <section className="related-packages section-pad">
          <div className="section-heading-row">
            <SectionTitle eyebrow={`THE ${selected.id.toUpperCase()} COLLECTION`} title={<>{selected.title}<br /><em>journeys.</em></>} />
            <button type="button" className="text-link" onClick={() => setParams({})}>Clear selection <X size={15} /></button>
          </div>
          <div className="package-grid">
            {matching.length ? matching.slice(0, 6).map((p, i) => <PackageCard item={p} index={i} key={p.id} />) : <EmptyState title="More journeys are coming together." copy="Start planning a bespoke journey that suits your travel style." />}
          </div>
        </section>
      )}
      <section className="experience-bottom">
        <Eyebrow>STILL DECIDING?</Eyebrow>
        <h2>We can help you<br /><em>find your feeling.</em></h2>
        <ButtonLink to="/plan-your-trip" variant="gold">Start with a conversation</ButtonLink>
      </section>
    </>
  );
}

export function AboutPage() {
  useSEO('Our story', 'The Aurelia philosophy: personal, thoughtful travel, planned around you.');
  return (
    <>
      <PageHero eyebrow="OUR PHILOSOPHY" title={<>An invitation<br />to travel <em>well.</em></>} copy="We believe the best journeys are felt long after you return. The small discoveries, the people you meet, the feeling of being exactly where you should be." image="/images/experiences/cultural-walk.jpg" />
      <section className="about-manifesto section-pad">
        <div><Eyebrow>THE AURELIA WAY</Eyebrow><h2>Travel is<br /><em>an art.</em></h2></div>
        <div>
          <p className="manifesto-lead">Not a list to complete. Not a race between landmarks. A chance to see differently, listen closely and make a place your own for a little while.</p>
          <p>Aurelia Journeys is an original demonstration brand built around a simple idea: thoughtful planning creates space for extraordinary moments. We bring together considered stays, local perspective and the practical details that help a journey feel effortless.</p>
          <p>Every trip begins with a conversation. We ask about the way you like to travel, what matters to you and what you hope to remember. Then we shape a first idea you can make yours.</p>
          <Link to="/plan-your-trip" className="text-link">Let’s begin a conversation <ArrowRight size={16} /></Link>
        </div>
      </section>
      <section className="about-visual">
        <Image src="/images/destinations/italy.jpg" alt="A sunlit village along the Italian coast" />
        <div>
          <Eyebrow>OUR APPROACH</Eyebrow>
          <h2>Personal by<br /><em>nature.</em></h2>
          <p>No two people travel in quite the same way. Your itinerary should reflect that: your pace, your curiosities, the details that make a trip yours.</p>
        </div>
      </section>
      <section className="values-section section-pad">
        <SectionTitle eyebrow="WHAT GUIDES US" title={<>Good travel begins<br /><em>with good questions.</em></>} />
        <div className="values-grid">
          {[
            ['Listen first', 'Understand what you hope to feel before recommending where to go.'],
            ['Choose with care', 'Prioritise a meaningful fit over a long list of options.'],
            ['Leave room', 'Build in breathing space for what you cannot plan in advance.'],
            ['Travel thoughtfully', 'Meet places with curiosity, respect and a willingness to learn.'],
          ].map(([title, copy], i) => <div className="value-card" key={title}><span>0{i + 1}</span><h3>{title}</h3><p>{copy}</p></div>)}
        </div>
      </section>
      <section className="destination-bottom-cta">
        <Eyebrow>YOUR NEXT CHAPTER</Eyebrow>
        <h2>Where will your<br /><em>story begin?</em></h2>
        <ButtonLink to="/plan-your-trip" variant="gold">Design a journey</ButtonLink>
      </section>
    </>
  );
}

export function JournalPage() {
  useSEO('Travel journal', 'Notes from the road: thoughtful travel stories, practical guides and destination inspiration.');
  return (
    <>
      <PageHero eyebrow="NOTES FROM THE ROAD" title={<>The world,<br /><em>in the details.</em></>} copy="Stories, observations and small things worth knowing before you go." image="/images/experiences/travel-journal.jpg" />
      <section className="journal-listing section-pad">
        <div className="journal-featured">
          {articles[0] && (
            <Link to={`/journal/${articles[0].slug}`}>
              <Image src={articles[0].image} alt={articles[0].title} />
              <div>
                <Eyebrow>FEATURED STORY · {articles[0].readingTime} MIN READ</Eyebrow>
                <h2>{articles[0].title}</h2>
                <p>{articles[0].excerpt}</p>
                <span className="text-link">Read the story <ArrowRight size={15} /></span>
              </div>
            </Link>
          )}
        </div>
        <div className="journal-grid">
          {articles.slice(1).map((a) => <JournalCard key={a.slug} article={a} />)}
        </div>
      </section>
      <section className="destination-bottom-cta">
        <Eyebrow>TAKE THE LONG WAY</Eyebrow>
        <h2>Let the stories<br /><em>lead somewhere.</em></h2>
        <ButtonLink to="/destinations" variant="gold">Explore destinations</ButtonLink>
      </section>
    </>
  );
}

export function ArticlePage() {
  const { slug = '' } = useParams();
  const article = articles.find((a) => a.slug === slug);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://travel-website-roan-seven.vercel.app';
  const articleLd = article
    ? [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: article.title,
          description: article.excerpt,
          image: article.image.startsWith('http') ? article.image : `${origin}${article.image}`,
          mainEntityOfPage: `${origin}/journal/${article.slug}`,
          publisher: { '@type': 'Organization', name: 'Aurelia Journeys' },
          articleSection: article.category,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Journal', item: `${origin}/journal` },
            { '@type': 'ListItem', position: 3, name: article.title, item: `${origin}/journal/${article.slug}` },
          ],
        },
      ]
    : undefined;
  useSEO(
    article?.title || 'Story not found',
    article?.excerpt || 'Read the Aurelia Journeys journal.',
    article ? { image: article.image, jsonLd: articleLd } : { robots: 'noindex, nofollow' },
  );
  if (!article) return <NotFoundPage />;
  return (
    <>
      <article className="article-page">
        <div className="article-back">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Journal', to: '/journal' }, { label: article.title }]} />
        </div>
        <Link to="/journal" className="article-back"><ArrowLeft size={15} /> BACK TO JOURNAL</Link>
        <header className="article-header">
          <Eyebrow>{article.category} · {article.readingTime} MIN READ</Eyebrow>
          <h1>{article.title}</h1>
          <p>{article.excerpt}</p>
        </header>
        <Image src={article.image} alt={article.title} className="article-cover" loading="eager" />
        <div className="article-body">
          <div className="article-sidebar">
            <span>IN THIS STORY</span>
            {article.body.map((part, i) => <a href={`#section-${i}`} key={part.heading}>{part.heading}</a>)}
            <span className="article-sidebar-divider" />
            <span>TRAVEL NOTES</span>
            {article.tips.map((x) => <small key={x}>{x}</small>)}
          </div>
          <div className="article-content">
            {article.body.map((part, i) => (
              <section id={`section-${i}`} key={part.heading}>
                {part.heading && <h2>{part.heading}</h2>}
                {part.paragraphs.map((p) => <p key={p}>{p}</p>)}
              </section>
            ))}
            <div className="article-tips">
              <Eyebrow>A FEW THINGS TO KEEP IN MIND</Eyebrow>
              <ul>{article.tips.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <Link className="article-trip-cta" to="/plan-your-trip">
              <span><Eyebrow>LET THE IDEA TAKE SHAPE</Eyebrow><strong>Make your own journey.</strong></span>
              <ArrowRight />
            </Link>
          </div>
        </div>
      </article>
      <section className="related-packages section-pad">
        <div className="section-heading-row">
          <SectionTitle eyebrow="KEEP WANDERING" title={<>More from the<br /><em>journal.</em></>} />
          <Link to="/journal" className="text-link">All stories <ArrowRight size={15} /></Link>
        </div>
        <div className="journal-grid">
          {articles.filter((a) => a.slug !== article.slug).slice(0, 3).map((a) => <JournalCard key={a.slug} article={a} />)}
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  useSEO('Contact and enquiries', 'Start a conversation about your next journey with Aurelia Journeys.');
  return (
    <>
      <PageHero eyebrow="WE’D LOVE TO HEAR WHAT YOU’RE IMAGINING" title={<>Every journey<br />starts with <em>hello.</em></>} copy="Tell us what you have in mind. There is no wrong place to begin." image="/images/experiences/romantic-dining.jpg" />
      <section className="contact-layout section-pad">
        <div className="contact-copy">
          <Eyebrow>A PERSONAL NOTE IS A GOOD START</Eyebrow>
          <h2>Tell us a little<br /><em>about your trip.</em></h2>
          <p>Share the details you already know. If you’re still figuring things out, that’s perfectly fine too.</p>
          <div className="contact-assurance">
            <ShieldCheck size={21} aria-hidden="true" />
            <div><strong>Your details stay private.</strong><span>Used only to respond to this demonstration enquiry.</span></div>
          </div>
          <p className="placeholder-disclosure">Aurelia Journeys is a demonstration brand. No verified business address or support number is presented.</p>
        </div>
        <div className="contact-form-card">
          <EnquiryForm type="contact" title="Start your enquiry" />
        </div>
      </section>
    </>
  );
}

export function PrivacyPage() {
  useSEO('Privacy note', 'How the Aurelia Journeys demonstration handles locally submitted enquiry data.');
  return (
    <article className="privacy-page">
      <Eyebrow>THE AURELIA JOURNEYS DEMONSTRATION</Eyebrow>
      <h1>A clear note<br /><em>on privacy.</em></h1>
      <p className="privacy-lead">This demonstration stores submitted travel enquiries in a local SQLite database when connected to the Express API server. It does not connect to a real travel agency or booking service.</p>
      <h2>What this demo collects</h2>
      <p>If you send an enquiry through the connected API, the server stores the contact details and travel preferences you provide so the form workflow can be demonstrated. It does not provide a public endpoint to read submitted enquiries.</p>
      <h2>Where details are stored</h2>
      <p>For local development, enquiry records are written to <code>server/data/aurelia.sqlite</code>, which is excluded from version control via <code>.gitignore</code>. The newsletter field in the footer and trip planner drafts store data only in local browser storage on this device.</p>
      <h2>Before production use</h2>
      <p>A real agency should replace this notice with its own privacy policy, retention schedule, access controls and consent language, and deploy the database with persistent, protected storage.</p>
      <Link className="text-link" to="/contact">Return to the contact page <ArrowRight size={15} /></Link>
    </article>
  );
}

export function NotFoundPage() {
  useSEO('Page not found', 'This Aurelia Journeys page could not be found.', { robots: 'noindex, nofollow' });
  return (
    <section className="not-found">
      <span>404 · A DIFFERENT ROUTE</span>
      <h1>This page took<br /><em>the scenic way.</em></h1>
      <p>We couldn’t find the place you were looking for. Let’s help you find another way forward.</p>
      <div>
        <ButtonLink to="/" variant="dark">Return home</ButtonLink>
        <Link className="text-link" to="/destinations">Explore destinations <ArrowRight size={15} /></Link>
      </div>
    </section>
  );
}
