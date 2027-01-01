import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { destinations, formatINR, packages, travelStyles } from '../data/travel';
import {
  MONTHS,
  normalizeBudgetParam,
  normalizeDestinationParam,
  normalizeDurationParam,
  normalizeMonthParam,
  normalizePriceParam,
  normalizeRegionParam,
  normalizeSortParam,
  normalizeStyleParam,
  normalizeTypeParam,
  pluralize,
  type SortOption,
} from '../lib/filters';
import {
  filterAndSortPackages,
  getPackagePriceBounds,
  getPackageSearchSuggestions,
  getSimilarPackages,
  getSmartEmptyRecoveryActions,
  type PackageFilterState,
} from '../lib/packages';
import { drawerVariants } from '../lib/motion';
import { ButtonLink, Eyebrow, Image, keepFocusInside, useSEO } from '../components/Shared';
import { Breadcrumb, FilterChip, useToast } from '../components/ui';
import { PackageMarketplaceCard } from '../components/PackageMarketplaceCard';
import { PackageCompare } from '../components/PackageCompare';

const ALL_STYLE_IDS = travelStyles.map((s) => s.id);
const REGIONS_LIST = Array.from(new Set(destinations.map((d) => d.region)));
const PRICE_BOUNDS = getPackagePriceBounds(packages);
const VALID_PKG_IDS = new Set(packages.map((p) => p.id));

const MARKETPLACE_FAQS = [
  {
    q: 'Are displayed prices confirmed booking rates?',
    a: 'No. Every price shown is an illustrative starting estimate per person based on sample itineraries. Your final quotation depends on exact travel dates, room selection, flights and availability.',
  },
  {
    q: 'Can every itinerary be tailored around our pace and dates?',
    a: 'Yes. Treat each package as an editorial starting point—days, stays, transfers and experiences can be adjusted via our trip planner or enquiry form.',
  },
  {
    q: 'How do comparison and saved journeys work?',
    a: 'Both your saved journeys and side-by-side comparison tray (up to 3 itineraries) are stored locally in this browser session on your device. They are not synced to an online account yet.',
  },
  {
    q: 'Are flights and visas included in the sample estimates?',
    a: 'International and domestic airfare, visa fees and travel insurance are excluded unless explicitly listed on a package detail page.',
  },
];

function readCompareIds(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('aurelia-compare') || '[]');
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((id): id is string => typeof id === 'string' && VALID_PKG_IDS.has(id)))).slice(0, 3);
  } catch {
    return [];
  }
}

export default function PackagesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'compact'>('grid');
  const [mobileSheet, setMobileSheet] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>(readCompareIds);
  const [compareOpen, setCompareOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const sheetRef = useRef<HTMLElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const rawQuery = params.get('q') || '';
  const destination = normalizeDestinationParam(params.get('destination'), destinations);
  const region = normalizeRegionParam(params.get('region'), destinations);
  const type = normalizeTypeParam(params.get('type'));
  const style = normalizeStyleParam(params.get('style'), ALL_STYLE_IDS);
  const budget = normalizeBudgetParam(params.get('budget'));
  const minPrice = normalizePriceParam(params.get('minPrice'), 0, 2000000);
  const maxPrice = normalizePriceParam(params.get('maxPrice'), 0, 2000000);
  const duration = normalizeDurationParam(params.get('duration'));
  const month = normalizeMonthParam(params.get('month'));
  const sort = normalizeSortParam(params.get('sort'));

  const [minDraft, setMinDraft] = useState(minPrice !== null ? String(minPrice) : '');
  const [maxDraft, setMaxDraft] = useState(maxPrice !== null ? String(maxPrice) : '');

  useEffect(() => {
    setMinDraft(minPrice !== null ? String(minPrice) : '');
    setMaxDraft(maxPrice !== null ? String(maxPrice) : '');
  }, [minPrice, maxPrice]);

  useEffect(() => {
    try {
      localStorage.setItem('aurelia-compare', JSON.stringify(compareIds));
    } catch {
      // Ignore storage errors
    }
  }, [compareIds]);

  const filterState: PackageFilterState = useMemo(
    () => ({ q: rawQuery, destination, region, type, style, budget, minPrice, maxPrice, duration, month, sort }),
    [rawQuery, destination, region, type, style, budget, minPrice, maxPrice, duration, month, sort],
  );

  // Normalize non-canonical, case-mismatched, or invalid URL params
  useEffect(() => {
    const canonical = new URLSearchParams();
    if (rawQuery.trim()) canonical.set('q', rawQuery);
    if (destination) canonical.set('destination', destination);
    if (region) canonical.set('region', region);
    if (type) canonical.set('type', type);
    if (style) canonical.set('style', style);
    if (budget && minPrice === null && maxPrice === null) canonical.set('budget', budget);
    if (minPrice !== null) canonical.set('minPrice', String(minPrice));
    if (maxPrice !== null) canonical.set('maxPrice', String(maxPrice));
    if (duration) canonical.set('duration', duration);
    if (month) canonical.set('month', month);
    if (sort !== 'recommended') canonical.set('sort', sort);
    if (canonical.toString() !== params.toString()) {
      setParams(canonical, { replace: true });
    }
  }, [rawQuery, destination, region, type, style, budget, minPrice, maxPrice, duration, month, sort, params, setParams]);

  const hasFilters = Boolean(
    rawQuery.trim() || destination || region || type || style || budget || minPrice !== null || maxPrice !== null || duration || month,
  );
  const isModifiedView = hasFilters || sort !== 'recommended';

  useSEO(
    'Curated journeys',
    `Explore ${packages.length} curated sample itineraries across India and worldwide. Filter by destination, travel style, duration, season and indicative budget.`,
    {
      image: '/images/hero/maldives-overwater.jpg',
      robots: isModifiedView ? 'noindex, follow' : 'index, follow',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Aurelia Journeys Collection',
          description: `Marketplace of ${packages.length} curated sample travel itineraries with illustrative INR estimates.`,
          url: typeof window !== 'undefined' ? `${window.location.origin}/packages` : '/packages',
        },
      ],
    },
  );

  // Close search dropdown on outside click
  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
        setActiveSuggestionIdx(-1);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  // Mobile filter sheet focus trap & scroll lock
  useEffect(() => {
    if (!mobileSheet) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSheet(false);
      else keepFocusInside(e, sheetRef.current);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus();
    };
  }, [mobileSheet]);

  const applyPatch = (patch: Partial<Record<keyof PackageFilterState, string | number | null>>, replace = false) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => {
      const str = v === null || v === undefined ? '' : String(v);
      if (!str || (k === 'sort' && str === 'recommended')) next.delete(k);
      else next.set(k, str);
    });
    if ('minPrice' in patch || 'maxPrice' in patch) {
      if ((patch.minPrice !== null && patch.minPrice !== undefined) || (patch.maxPrice !== null && patch.maxPrice !== undefined)) {
        next.delete('budget');
      }
    }
    if ('budget' in patch && patch.budget) {
      next.delete('minPrice');
      next.delete('maxPrice');
    }
    setParams(next, { replace });
  };

  const resetAll = () => {
    setMinDraft('');
    setMaxDraft('');
    setParams({}, { replace: false });
  };

  const commitPriceRange = (minRaw: string, maxRaw: string) => {
    const minVal = normalizePriceParam(minRaw.replace(/[^\d]/g, ''), 0, 2000000);
    const maxVal = normalizePriceParam(maxRaw.replace(/[^\d]/g, ''), 0, 2000000);
    applyPatch({ minPrice: minVal, maxPrice: maxVal, budget: '' }, false);
  };

  const filtered = useMemo(
    () => filterAndSortPackages(packages, destinations, filterState),
    [filterState],
  );

  const suggestions = useMemo(
    () => getPackageSearchSuggestions(rawQuery, packages, destinations, travelStyles),
    [rawQuery],
  );

  const recoveryActions = useMemo(
    () => (filtered.length === 0 ? getSmartEmptyRecoveryActions(packages, destinations, filterState) : []),
    [filtered.length, filterState],
  );

  const recommendations = useMemo(
    () => (filtered.length > 0 && filtered.length <= 3 ? getSimilarPackages(filtered, packages, 3) : []),
    [filtered],
  );

  const styleCounts = useMemo(
    () =>
      Object.fromEntries(
        travelStyles.map((s) => [s.id, packages.filter((p) => p.travelStyles.includes(s.id) || p.category === s.id).length]),
      ),
    [],
  );

  const comparedPackages = useMemo(
    () => compareIds.map((id) => packages.find((p) => p.id === id)).filter((p): p is (typeof packages)[number] => Boolean(p)),
    [compareIds],
  );

  const toggleCompare = (pkgId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(pkgId)) {
        toast.notify('Removed from comparison', 'info');
        return prev.filter((id) => id !== pkgId);
      }
      if (prev.length >= 3) {
        toast.notify('Compare up to 3 journeys at a time', 'info');
        return prev;
      }
      const next = [...prev, pkgId];
      toast.notify(`Added to comparison (${next.length}/3)`, 'success');
      return next;
    });
  };

  const activeFilterCount = [
    Boolean(destination),
    Boolean(region),
    Boolean(type),
    Boolean(style),
    Boolean(budget || minPrice !== null || maxPrice !== null),
    Boolean(duration),
    Boolean(month),
  ].filter(Boolean).length;

  const handleSuggestionSelect = (idx: number) => {
    const item = suggestions[idx];
    if (!item) return;
    setSearchFocused(false);
    setActiveSuggestionIdx(-1);
    if (item.type === 'package' && item.href) {
      navigate(item.href);
    } else if (item.type === 'style') {
      applyPatch({ style: item.value, q: '' });
    } else {
      const dest = destinations.find((d) => d.name === item.value);
      applyPatch({ destination: dest ? dest.id : '', q: dest ? '' : item.value });
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchFocused || !suggestions.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeSuggestionIdx >= 0) {
      e.preventDefault();
      handleSuggestionSelect(activeSuggestionIdx);
    } else if (e.key === 'Escape') {
      setSearchFocused(false);
      setActiveSuggestionIdx(-1);
    }
  };

  const renderFilterFields = (scope: 'desktop' | 'mobile') => (
    <div className="pkg-filter-groups">
      <details className="pkg-filter-group" open>
        <summary>
          <span>Destination &amp; region</span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div className="pkg-filter-body">
          <label>
            <span>Journey type</span>
            <select value={type} onChange={(e) => applyPatch({ type: e.target.value })}>
              <option value="">Domestic &amp; international</option>
              <option value="International">International</option>
              <option value="Domestic">Domestic (India)</option>
            </select>
          </label>
          <label>
            <span>Destination</span>
            <select value={destination} onChange={(e) => applyPatch({ destination: e.target.value })}>
              <option value="">All {destinations.length} destinations</option>
              {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label>
            <span>Region</span>
            <select value={region} onChange={(e) => applyPatch({ region: e.target.value })}>
              <option value="">All regions</option>
              {REGIONS_LIST.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
        </div>
      </details>

      <details className="pkg-filter-group" open>
        <summary>
          <span>Indicative budget (INR)</span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div className="pkg-filter-body">
          <div className="pkg-radio-group" role="radiogroup" aria-label="Budget brackets">
            {[
              { id: '', label: 'Any budget' },
              { id: 'under-100k', label: 'Under ₹1 lakh' },
              { id: '100k-200k', label: '₹1 – ₹2 lakh' },
              { id: 'over-200k', label: 'Over ₹2 lakh' },
            ].map((opt) => (
              <label key={opt.id || 'all'} className="pkg-radio-row">
                <input
                  type="radio"
                  name={`${scope}-pkg-budget-preset`}
                  checked={budget === opt.id && minPrice === null && maxPrice === null}
                  onChange={() => applyPatch({ budget: opt.id, minPrice: null, maxPrice: null })}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
          <div className="pkg-price-range-row">
            <label>
              <span>Min (₹)</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={5000}
                placeholder={String(PRICE_BOUNDS.min)}
                value={minDraft}
                onChange={(e) => setMinDraft(e.target.value)}
                onBlur={() => commitPriceRange(minDraft, maxDraft)}
                onKeyDown={(e) => e.key === 'Enter' && commitPriceRange(minDraft, maxDraft)}
              />
            </label>
            <label>
              <span>Max (₹)</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={5000}
                placeholder={String(PRICE_BOUNDS.max)}
                value={maxDraft}
                onChange={(e) => setMaxDraft(e.target.value)}
                onBlur={() => commitPriceRange(minDraft, maxDraft)}
                onKeyDown={(e) => e.key === 'Enter' && commitPriceRange(minDraft, maxDraft)}
              />
            </label>
          </div>
          <button type="button" className="pkg-apply-price-btn" onClick={() => commitPriceRange(minDraft, maxDraft)}>
            Apply price range
          </button>
        </div>
      </details>

      <details className="pkg-filter-group" open>
        <summary>
          <span>Duration</span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div className="pkg-filter-body">
          <div className="pkg-radio-group" role="radiogroup" aria-label="Trip duration">
            {[
              { id: '', label: 'Any length' },
              { id: 'short', label: 'Short breaks · 1–5 days' },
              { id: 'week', label: 'Classic week · 6–8 days' },
              { id: 'long', label: 'Extended · 9+ days' },
            ].map((opt) => (
              <label key={opt.id || 'all'} className="pkg-radio-row">
                <input
                  type="radio"
                  name={`${scope}-pkg-duration`}
                  checked={duration === opt.id}
                  onChange={() => applyPatch({ duration: opt.id })}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      </details>

      <details className="pkg-filter-group" open>
        <summary>
          <span>Preferred season</span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div className="pkg-filter-body">
          <label>
            <span>Recommended travel month</span>
            <select value={month} onChange={(e) => applyPatch({ month: e.target.value })}>
              <option value="">Any month</option>
              {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
        </div>
      </details>

      <div className="pkg-sidebar-honesty">
        <strong>About stay &amp; inclusion filters</strong>
        <p>All {packages.length} sample itineraries currently share boutique 4-star stays, daily breakfast, private transfers and flights excluded. Attribute filters unlock once supplier inventory varies.</p>
      </div>
    </div>
  );

  return (
    <div className={comparedPackages.length > 0 ? 'pkg-page-has-tray' : ''}>
      <section className="pkg-hero">
        <Image src="/images/hero/maldives-overwater.jpg" alt="Turquoise lagoon and overwater villas representing Aurelia Journeys" loading="eager" />
        <div className="pkg-hero-shade" aria-hidden="true" />
        <div className="pkg-hero-inner">
          <Breadcrumb light items={[{ label: 'Home', to: '/' }, { label: 'Journeys' }]} />
          <Eyebrow>THE AURELIA COLLECTION · {packages.length} SAMPLE ITINERARIES</Eyebrow>
          <h1>Journeys with<br /><em>meaning.</em></h1>
          <p>Thoughtful starting points from {formatINR(PRICE_BOUNDS.min)} to {formatINR(PRICE_BOUNDS.max)} per person, shaped around your pace.</p>
        </div>
      </section>

      <section className="pkg-marketplace section-pad">
        <div className="pkg-discovery-bar">
          <div className="pkg-search-wrap" ref={searchWrapRef}>
            <label htmlFor="marketplace-search" className="sr-only">Search journeys by destination, experience or keyword</label>
            <Search size={18} aria-hidden="true" />
            <input
              id="marketplace-search"
              type="search"
              autoComplete="off"
              role="combobox"
              aria-expanded={searchFocused && suggestions.length > 0}
              aria-controls="pkg-search-suggestions"
              aria-autocomplete="list"
              placeholder="Search Bali, rail, temples, Uluwatu, honeymoon…"
              value={rawQuery}
              onFocus={() => setSearchFocused(true)}
              onKeyDown={handleSearchKeyDown}
              onChange={(e) => {
                applyPatch({ q: e.target.value }, true);
                setSearchFocused(true);
                setActiveSuggestionIdx(-1);
              }}
            />
            {rawQuery && (
              <button
                type="button"
                className="dest-search-clear"
                aria-label="Clear search query"
                onClick={() => applyPatch({ q: '' })}
              >
                <X size={16} />
              </button>
            )}
            <AnimatePresence>
              {searchFocused && suggestions.length > 0 && (
                <motion.ul
                  id="pkg-search-suggestions"
                  className="pkg-search-suggestions"
                  role="listbox"
                  aria-label="Journey search suggestions"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16 }}
                >
                  {suggestions.map((s, idx) => (
                    <li key={`${s.type}-${s.label}`} role="option" aria-selected={idx === activeSuggestionIdx}>
                      <button
                        type="button"
                        className={idx === activeSuggestionIdx ? 'is-highlighted' : ''}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSuggestionSelect(idx);
                        }}
                      >
                        <span>{s.label}</span>
                        <small>{s.meta}</small>
                      </button>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          <div className="pkg-bar-controls">
            <label className="pkg-sort-control">
              <span className="sr-only">Sort journeys</span>
              <select value={sort} onChange={(e) => applyPatch({ sort: e.target.value as SortOption })}>
                <option value="recommended">Sort: Recommended</option>
                <option value="low">Price: Low to high</option>
                <option value="high">Price: High to low</option>
                <option value="duration">Duration: Shortest first</option>
                <option value="duration-desc">Duration: Longest first</option>
                <option value="alpha">Title: A to Z</option>
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>

            <div className="pkg-view-toggle" role="group" aria-label="Result view layout">
              <button
                type="button"
                className={viewMode === 'grid' ? 'is-active' : ''}
                aria-pressed={viewMode === 'grid'}
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={viewMode === 'compact' ? 'is-active' : ''}
                aria-pressed={viewMode === 'compact'}
                aria-label="List view"
                onClick={() => setViewMode('compact')}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="pkg-mobile-filter-trigger"
          aria-expanded={mobileSheet}
          onClick={() => setMobileSheet(true)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          Filter &amp; sort journeys{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </button>

        <div className="pkg-style-strip" role="group" aria-label="Filter by travel style">
          <button
            type="button"
            className={`pkg-style-pill ${!style ? 'is-active' : ''}`}
            aria-pressed={!style}
            onClick={() => applyPatch({ style: '' })}
          >
            All styles <span>({packages.length})</span>
          </button>
          {travelStyles.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`pkg-style-pill ${style === s.id ? 'is-active' : ''}`}
              aria-pressed={style === s.id}
              onClick={() => applyPatch({ style: style === s.id ? '' : s.id })}
            >
              {s.id} <span>({styleCounts[s.id] || 0})</span>
            </button>
          ))}
        </div>

        <div className="pkg-layout">
          <aside className="pkg-sidebar" aria-label="Journey filters">
            <div className="pkg-sidebar-head">
              <h2>Refine journeys</h2>
              {hasFilters && (
                <button type="button" className="pkg-reset-link" onClick={resetAll}>
                  Reset all
                </button>
              )}
            </div>
            {renderFilterFields('desktop')}
          </aside>

          <div className="pkg-results-col">
            <div className="pkg-results-meta">
              <p className="results-count" aria-live="polite">
                <strong>{filtered.length}</strong> thoughtfully planned {pluralize(filtered.length, 'journey')}
                {comparedPackages.length > 0 && (
                  <button type="button" className="pkg-inline-compare-link" onClick={() => setCompareOpen(true)}>
                    · View comparison ({comparedPackages.length}/3)
                  </button>
                )}
              </p>
              <span className="pkg-price-basis-note">Illustrative per-person estimates · INR</span>
            </div>

            {hasFilters && (
              <div className="active-filter-chips" aria-label="Active journey filters">
                {rawQuery.trim() && <FilterChip label={`Search: ${rawQuery.trim()}`} onRemove={() => applyPatch({ q: '' })} />}
                {type && <FilterChip label={type} onRemove={() => applyPatch({ type: '' })} />}
                {destination && (
                  <FilterChip
                    label={destinations.find((d) => d.id === destination)?.name || destination}
                    onRemove={() => applyPatch({ destination: '' })}
                  />
                )}
                {region && <FilterChip label={region} onRemove={() => applyPatch({ region: '' })} />}
                {style && <FilterChip label={style} onRemove={() => applyPatch({ style: '' })} />}
                {budget && minPrice === null && maxPrice === null && (
                  <FilterChip
                    label={budget === 'under-100k' ? 'Under ₹1 lakh' : budget === '100k-200k' ? '₹1–2 lakh' : 'Over ₹2 lakh'}
                    onRemove={() => applyPatch({ budget: '' })}
                  />
                )}
                {(minPrice !== null || maxPrice !== null) && (
                  <FilterChip
                    label={`₹${(minPrice ?? PRICE_BOUNDS.min).toLocaleString('en-IN')} – ₹${(maxPrice ?? PRICE_BOUNDS.max).toLocaleString('en-IN')}`}
                    onRemove={() => {
                      setMinDraft('');
                      setMaxDraft('');
                      applyPatch({ minPrice: null, maxPrice: null });
                    }}
                  />
                )}
                {duration && (
                  <FilterChip
                    label={duration === 'short' ? '1–5 days' : duration === 'week' ? '6–8 days' : '9+ days'}
                    onRemove={() => applyPatch({ duration: '' })}
                  />
                )}
                {month && <FilterChip label={`Best in ${month}`} onRemove={() => applyPatch({ month: '' })} />}
                <button type="button" className="filter-reset" onClick={resetAll}>Clear all</button>
              </div>
            )}

            {filtered.length > 0 ? (
              <div className={viewMode === 'compact' ? 'pkg-list-stack' : 'pkg-market-grid'}>
                {filtered.map((pkg, idx) => (
                  <PackageMarketplaceCard
                    key={pkg.id}
                    item={pkg}
                    variant={viewMode === 'compact' ? 'compact' : 'grid'}
                    index={idx}
                    compared={compareIds.includes(pkg.id)}
                    compareDisabled={compareIds.length >= 3}
                    onToggleCompare={toggleCompare}
                  />
                ))}
              </div>
            ) : (
              <div className="pkg-empty-recovery">
                <Eyebrow>NO EXACT MATCHES</Eyebrow>
                <h3>No journeys match this exact combination.</h3>
                <p>Try loosening one filter below, browse every sample itinerary, or start a custom planning brief.</p>
                {recoveryActions.length > 0 && (
                  <div className="pkg-recovery-chips">
                    {recoveryActions.map((act) => (
                      <button
                        key={act.key}
                        type="button"
                        className="pkg-recovery-btn"
                        onClick={() => applyPatch(act.patch)}
                      >
                        {act.label} <span>({act.count} {pluralize(act.count, 'journey')})</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="pkg-empty-ctas">
                  <button type="button" className="button button-outline" onClick={resetAll}>
                    Browse all {packages.length} journeys
                  </button>
                  <ButtonLink to="/plan-your-trip" variant="dark">
                    Plan a bespoke journey
                  </ButtonLink>
                </div>
              </div>
            )}

            <p className="pricing-note">
              <i aria-hidden="true" />
              Sample itineraries and illustrative starting estimates only. Final quotation subject to dates, rooms and availability. Select “Compare” on up to 3 journeys to inspect details side by side.
            </p>
          </div>
        </div>
      </section>

      {recommendations.length > 0 && (
        <section className="pkg-recommendations section-pad">
          <div className="section-heading-row">
            <div>
              <Eyebrow>SIMILAR STARTING POINTS</Eyebrow>
              <h2>You might also <em>consider.</em></h2>
              <p className="pkg-rec-note">Matched deterministically by overlapping travel style, region, comparable budget and trip length.</p>
            </div>
            <button type="button" className="text-link" onClick={resetAll}>
              All {packages.length} journeys <ArrowRight size={15} />
            </button>
          </div>
          <div className="pkg-rec-grid">
            {recommendations.map((pkg, idx) => (
              <PackageMarketplaceCard
                key={pkg.id}
                item={pkg}
                variant="related"
                index={idx}
                compared={compareIds.includes(pkg.id)}
                compareDisabled={compareIds.length >= 3}
                onToggleCompare={toggleCompare}
              />
            ))}
          </div>
        </section>
      )}

      <section className="dest-planning-banner">
        <div>
          <Eyebrow>TAILORED AROUND YOU</Eyebrow>
          <h2>Use any journey as<br />your <em>first draft.</em></h2>
          <p>Want to add extra nights, pair two regions or shift your travel month? Tell us what matters and build a custom brief in minutes.</p>
          <div className="pkg-banner-actions">
            <ButtonLink to="/plan-your-trip" variant="gold">Plan your trip</ButtonLink>
            <Link to="/destinations" className="text-link pkg-banner-link">Explore {destinations.length} destinations <ArrowRight size={15} /></Link>
          </div>
        </div>
        <div className="dest-planning-banner-media">
          <Image src="/images/editorial/kyoto-courtyard.jpg" alt="Serene courtyard atmosphere illustrating bespoke itinerary planning" />
        </div>
      </section>

      <section className="pkg-faq-section">
        <Eyebrow>BEFORE YOU ENQUIRE</Eyebrow>
        <h2>Questions about our <em>journeys.</em></h2>
        {MARKETPLACE_FAQS.map((item, idx) => (
          <div className="faq-item" key={item.q}>
            <button type="button" aria-expanded={openFaq === idx} onClick={() => setOpenFaq(openFaq === idx ? null : idx)}>
              <span>{item.q}</span>
              <ChevronDown size={17} aria-hidden="true" />
            </button>
            <AnimatePresence>
              {openFaq === idx && (
                <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  {item.a}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        ))}
      </section>

      <PackageCompare
        selected={comparedPackages}
        isOpen={compareOpen}
        onOpen={() => setCompareOpen(true)}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onClear={() => {
          setCompareIds([]);
          setCompareOpen(false);
        }}
      />

      <AnimatePresence>
        {mobileSheet && (
          <>
            <motion.div className="drawer-scrim" aria-hidden="true" onClick={() => setMobileSheet(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.aside
              ref={sheetRef}
              className="side-drawer pkg-mobile-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="pkg-sheet-title"
              variants={drawerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              <div className="drawer-head">
                <div>
                  <span className="eyebrow">REFINE &amp; SORT</span>
                  <h2 id="pkg-sheet-title">Filter journeys</h2>
                </div>
                <button type="button" className="icon-button" aria-label="Close journey filters" onClick={() => setMobileSheet(false)}>
                  <X />
                </button>
              </div>
              <div className="pkg-mobile-sheet-scroll">
                <label className="pkg-sheet-sort">
                  <span>Sort order</span>
                  <select value={sort} onChange={(e) => applyPatch({ sort: e.target.value as SortOption })}>
                    <option value="recommended">Recommended</option>
                    <option value="low">Price: Low to high</option>
                    <option value="high">Price: High to low</option>
                    <option value="duration">Duration: Shortest first</option>
                    <option value="duration-desc">Duration: Longest first</option>
                    <option value="alpha">Title: A to Z</option>
                  </select>
                </label>
                {renderFilterFields('mobile')}
              </div>
              <div className="filter-sheet-actions">
                <button type="button" className="button button-outline" onClick={resetAll}>Reset</button>
                <button type="button" className="button button-primary" style={{ flex: 1 }} onClick={() => setMobileSheet(false)}>
                  Show {filtered.length} {pluralize(filtered.length, 'journey')}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
