import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, MapPin, SlidersHorizontal, X } from 'lucide-react';
import { destinations, travelStyles } from '../data/travel';
import { isRecommendedMonth } from '../data/travel';
import type { TravelStyle } from '../types';
import {
  MONTHS,
  normalizeDestinationKindParam,
  normalizeMonthParam,
  normalizeRegionParam,
  normalizeStyleParam,
  pluralize,
} from '../lib/filters';
import { drawerVariants } from '../lib/motion';
import { ButtonLink, DestinationCard, EmptyState, Eyebrow, Image, keepFocusInside, useSEO } from '../components/Shared';
import { FilterChip } from '../components/ui';

const ALL_STYLE_IDS = travelStyles.map((s) => s.id);
const regions = ['All regions', ...Array.from(new Set(destinations.map((d) => d.region)))];

export default function DestinationsPage() {
  useSEO(
    'Explore destinations',
    `Explore ${destinations.length} curated destinations across India and around the world with Aurelia Journeys.`,
    {
      image: '/images/destinations/italy.jpg',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Aurelia Journeys Destinations',
          description: `Curated collection of ${destinations.length} destinations across India and worldwide.`,
          url: typeof window !== 'undefined' ? `${window.location.origin}/destinations` : '/destinations',
        },
      ],
    },
  );

  const [params, setParams] = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);

  const query = params.get('q') || '';
  const kind = normalizeDestinationKindParam(params.get('type'));
  const region = normalizeRegionParam(params.get('region'), destinations) || 'All regions';
  const style = normalizeStyleParam(params.get('style'), ALL_STYLE_IDS);
  const month = normalizeMonthParam(params.get('month'));

  const activeFilterCount = [
    kind !== 'All destinations',
    region !== 'All regions',
    Boolean(style),
    Boolean(month),
  ].filter(Boolean).length;

  useEffect(() => {
    if (!sheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
      else keepFocusInside(e, sheetRef.current);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus();
    };
  }, [sheetOpen]);

  const update = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'All destinations' || value === 'All regions') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace });
  };

  const reset = () => setParams({}, { replace: false });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter(
      (d) =>
        (!q || `${d.name} ${d.country} ${d.region} ${d.tagline}`.toLowerCase().includes(q)) &&
        (kind === 'All destinations' || (kind === 'India' && d.domestic) || (kind === 'International' && !d.domestic)) &&
        (region === 'All regions' || region === d.region) &&
        (!style || d.styles.includes(style as TravelStyle)) &&
        (!month || isRecommendedMonth(d.bestTime, month)),
    );
  }, [query, kind, region, style, month]);

  return (
    <>
      <section className="page-hero">
        <Image src="/images/destinations/italy.jpg" alt="Sunlit terraced coastline overlooking the Mediterranean" loading="eager" />
        <div className="page-hero-shade" aria-hidden="true" />
        <div className="page-hero-content">
          <Eyebrow>A COLLECTION OF {destinations.length} PLACES</Eyebrow>
          <h1>Somewhere<br /><em>to begin.</em></h1>
          <p>Places chosen for the way they make you feel, and the stories waiting to unfold.</p>
        </div>
        <span className="page-hero-index" aria-hidden="true">AURELIA JOURNEYS</span>
      </section>

      <section className="listing-section section-pad">
        <div className="dest-quick-pills" role="group" aria-label="Quick destination filters">
          {(['All destinations', 'International', 'India'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={`ui-chip ${kind === option ? 'is-active' : ''}`}
              aria-pressed={kind === option}
              onClick={() => update('type', option)}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="listing-toolbar">
          <label className="search-field">
            <span className="sr-only">Search destinations</span>
            <MapPin size={18} aria-hidden="true" />
            <input
              placeholder="Search a place, country or region"
              value={query}
              onChange={(e) => update('q', e.target.value, true)}
            />
            {query && (
              <button
                type="button"
                className="dest-search-clear"
                aria-label="Clear search"
                onClick={() => update('q', '', false)}
              >
                <X size={16} />
              </button>
            )}
          </label>

          <div className="dest-desktop-filters">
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
            <label className="select-control">
              <span className="sr-only">Best travel month</span>
              <select value={month} onChange={(e) => update('month', e.target.value)}>
                <option value="">Any season</option>
                {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>
          </div>
        </div>

        <button
          type="button"
          className="dest-mobile-filter-btn"
          aria-expanded={sheetOpen}
          onClick={() => setSheetOpen(true)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          Filter destinations{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </button>

        {(query.trim() || activeFilterCount > 0) && (
          <div className="active-filter-chips" aria-label="Active destination filters">
            {query.trim() && <FilterChip label={`Search: ${query.trim()}`} onRemove={() => update('q', '', false)} />}
            {kind !== 'All destinations' && <FilterChip label={kind} onRemove={() => update('type', '', false)} />}
            {region !== 'All regions' && <FilterChip label={region} onRemove={() => update('region', '', false)} />}
            {style && <FilterChip label={style} onRemove={() => update('style', '', false)} />}
            {month && <FilterChip label={`Best in ${month}`} onRemove={() => update('month', '', false)} />}
            <button type="button" className="filter-reset" onClick={reset}>Reset all</button>
          </div>
        )}

        <div className="dest-meta-bar">
          <p className="results-count" aria-live="polite">
            {filtered.length} {pluralize(filtered.length, 'place')} to explore <span>·</span> Curated for the curious
          </p>
        </div>

        {filtered.length ? (
          <div className="destination-list-grid is-uniform">
            {filtered.map((d, i) => (
              <DestinationCard item={d} key={d.id} number={String(i + 1).padStart(2, '0')} showMeta />
            ))}
          </div>
        ) : (
          <EmptyState title="No places match just yet." copy="Try a different region, season or travel style." reset={reset} />
        )}
      </section>

      <section className="dest-planning-banner">
        <div>
          <Eyebrow>NOT SURE WHERE TO GO?</Eyebrow>
          <h2>Begin with how you<br />want to <em>feel.</em></h2>
          <p>Share your preferred travel month, pace and company—our trip planner turns your instincts into a structured starting brief.</p>
          <ButtonLink to="/plan-your-trip" variant="gold">Plan a bespoke journey</ButtonLink>
        </div>
        <div className="dest-planning-banner-media">
          <Image src="/images/experiences/amalfi-yacht.jpg" alt="Mediterranean sailing view inspiring bespoke journeys" />
        </div>
      </section>

      <AnimatePresence>
        {sheetOpen && (
          <>
            <motion.div className="drawer-scrim" aria-hidden="true" onClick={() => setSheetOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.aside
              ref={sheetRef}
              className="side-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="dest-filter-sheet-title"
              variants={drawerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div className="drawer-head">
                <div>
                  <span className="eyebrow">REFINE DISCOVERY</span>
                  <h2 id="dest-filter-sheet-title">Filter destinations</h2>
                </div>
                <button type="button" className="icon-button" aria-label="Close destination filters" onClick={() => setSheetOpen(false)}>
                  <X />
                </button>
              </div>
              <div className="filter-sheet-fields">
                <label>
                  Domestic or international
                  <select value={kind} onChange={(e) => update('type', e.target.value)}>
                    <option value="All destinations">All destinations</option>
                    <option value="India">India</option>
                    <option value="International">International</option>
                  </select>
                </label>
                <label>
                  Region
                  <select value={region} onChange={(e) => update('region', e.target.value)}>
                    {regions.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </label>
                <label>
                  Travel style
                  <select value={style} onChange={(e) => update('style', e.target.value)}>
                    <option value="">All travel styles</option>
                    {travelStyles.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
                  </select>
                </label>
                <label>
                  Preferred month
                  <select value={month} onChange={(e) => update('month', e.target.value)}>
                    <option value="">Any season</option>
                    {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </label>
              </div>
              <div className="filter-sheet-actions">
                <button type="button" className="button button-outline" onClick={reset}>Reset</button>
                <button type="button" className="button button-primary" style={{ flex: 1 }} onClick={() => setSheetOpen(false)}>
                  Show {filtered.length} {pluralize(filtered.length, 'place')}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
