import { useEffect, useMemo, useRef, useState, createContext, useContext, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, Bookmark, Car, Check, Compass, Heart, Plane, Search, UtensilsCrossed, X } from 'lucide-react';
import { articles, destinations, formatINR, packages, travelStyles } from '../data/travel';
import { imageVariants } from '../data/imageVariants';
import { formatLocation } from '../lib/filters';
import { drawerVariants, DURATION, EASE_EDITORIAL, modalVariants, revealVariants } from '../lib/motion';
import { useToast } from './ui';
export { Header } from './Header';
export { Footer } from './Footer';

export function keepFocusInside(event: KeyboardEvent, container: HTMLElement | null) {
  if (event.key !== 'Tab' || !container) return;
  const nodes = [...container.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter((node) => node.offsetParent !== null);
  if (!nodes.length) {
    event.preventDefault();
    return;
  }
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export function useSEO(
  title: string,
  description: string,
  options?: { image?: string; jsonLd?: Record<string, unknown>[]; robots?: string },
) {
  const jsonLdStr = options?.jsonLd ? JSON.stringify(options.jsonLd) : '';
  const image = options?.image || '';
  const robots = options?.robots || '';
  useEffect(() => {
    const fullTitle = `${title} | Aurelia Journeys`;
    document.title = fullTitle;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.append(meta);
    }
    meta.setAttribute('content', description);
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    const url = `${window.location.origin}${window.location.pathname}`;
    canonical.href = url;
    const setMeta = (selector: string, key: string, value: string) => {
      let tag = document.querySelector(selector) as HTMLMetaElement | null;
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(selector.includes('property=') ? 'property' : 'name', key);
        document.head.append(tag);
      }
      tag.setAttribute('content', value);
    };
    setMeta('meta[property="og:title"]', 'og:title', fullTitle);
    setMeta('meta[property="og:description"]', 'og:description', description);
    setMeta('meta[property="og:type"]', 'og:type', 'website');
    setMeta('meta[property="og:url"]', 'og:url', url);
    setMeta('meta[name="twitter:card"]', 'twitter:card', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', 'twitter:title', fullTitle);
    setMeta('meta[name="twitter:description"]', 'twitter:description', description);

    const resolvedImage = image || '/images/social/aurelia-og-default.jpg';
    const absImage = resolvedImage.startsWith('http') ? resolvedImage : `${window.location.origin}${resolvedImage}`;
    setMeta('meta[property="og:image"]', 'og:image', absImage);
    setMeta('meta[name="twitter:image"]', 'twitter:image', absImage);

    const robotsTag = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (robots) {
      setMeta('meta[name="robots"]', 'robots', robots);
    } else if (robotsTag) {
      robotsTag.setAttribute('content', 'index, follow');
    }

    const existingLd = [...document.querySelectorAll('script[data-aurelia-ld="true"]')];
    existingLd.forEach((node) => node.remove());
    if (jsonLdStr) {
      const parsed = JSON.parse(jsonLdStr) as Record<string, unknown>[];
      parsed.forEach((schema) => {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.dataset.aureliaLd = 'true';
        script.textContent = JSON.stringify(schema);
        document.head.append(script);
      });
    }
    return () => {
      [...document.querySelectorAll('script[data-aurelia-ld="true"]')].forEach((node) => node.remove());
      const activeRobots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
      if (activeRobots && robots) activeRobots.setAttribute('content', 'index, follow');
    };
  }, [title, description, image, jsonLdStr, robots]);
}

export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={reduce ? undefined : revealVariants}
      initial={reduce ? false : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      transition={reduce ? { duration: 0 } : { duration: DURATION.reveal, delay, ease: EASE_EDITORIAL }}
    >
      {children}
    </motion.div>
  );
}

export function Image({
  src,
  alt,
  className = '',
  loading = 'lazy',
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  fetchPriority,
  ...props
}: {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  sizes?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
  [key: string]: unknown;
}) {
  const [failed, setFailed] = useState(false);
  const meta = !failed ? imageVariants[src] : undefined;
  return (
    <img
      src={failed ? '/icons/favicon.svg' : src}
      srcSet={meta?.srcSet}
      sizes={meta ? sizes : undefined}
      width={meta?.width}
      height={meta?.height}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      onError={() => setFailed(true)}
      {...props}
    />
  );
}

export function Brand({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return (
    <Link to="/" aria-label="Aurelia Journeys home" className={`brand ${className}`}>
      <img src={`/icons/logo-${light ? 'light' : 'dark'}.svg`} alt="Aurelia Journeys" />
    </Link>
  );
}

type WishCtx = { saved: string[]; toggle: (id: string) => void; has: (id: string) => boolean; open: () => void };
const WishContext = createContext<WishCtx | null>(null);

function readWishlist(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('aurelia-wishlist') || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && (x.startsWith('destination:') || x.startsWith('package:')));
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<string[]>(readWishlist);
  const [drawer, setDrawer] = useState(false);
  const toast = useToast();
  useEffect(() => {
    try {
      localStorage.setItem('aurelia-wishlist', JSON.stringify(saved));
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }, [saved]);
  const ctx = useMemo<WishCtx>(
    () => ({
      saved,
      toggle: (id) =>
        setSaved((v) => {
          const removing = v.includes(id);
          toast.notify(removing ? 'Removed from saved journeys' : 'Saved to your collection', removing ? 'info' : 'success');
          return removing ? v.filter((x) => x !== id) : [...v, id];
        }),
      has: (id) => saved.includes(id),
      open: () => setDrawer(true),
    }),
    [saved, toast],
  );
  return (
    <WishContext.Provider value={ctx}>
      {children}
      <WishDrawer open={drawer} close={() => setDrawer(false)} saved={saved} toggle={ctx.toggle} />
    </WishContext.Provider>
  );
}

export function useWishlist() {
  const value = useContext(WishContext);
  if (!value) throw new Error('WishlistProvider missing');
  return value;
}

function WishDrawer({ open, close, saved, toggle }: { open: boolean; close: () => void; saved: string[]; toggle: (id: string) => void }) {
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    const returnFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('.drawer-head button')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      else keepFocusInside(event, panelRef.current);
    };
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', key);
      returnFocus?.focus();
    };
  }, [open, close]);
  const items = saved
    .map((id) => {
      const [type, slug] = id.split(':');
      if (type === 'destination') {
        const dest = destinations.find((x) => x.slug === slug);
        return dest ? { id, title: dest.name, href: `/destinations/${slug}`, image: dest.image } : null;
      }
      const pkg = packages.find((x) => x.slug === slug);
      return pkg ? { id, title: pkg.title, href: `/packages/${slug}`, image: pkg.heroImage } : null;
    })
    .filter((item): item is { id: string; title: string; href: string; image: string } => Boolean(item));

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="drawer-scrim" aria-hidden="true" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside
            ref={panelRef}
            className="side-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wish-title"
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="drawer-head">
              <div>
                <span className="eyebrow">YOUR COLLECTION</span>
                <h2 id="wish-title">Saved journeys</h2>
              </div>
              <button type="button" className="icon-button" onClick={close} aria-label="Close saved journeys">
                <X />
              </button>
            </div>
            {items.length ? (
              <div className="drawer-items">
                {items.map((item) => (
                  <div className="drawer-item" key={item.id}>
                    <Link to={item.href} onClick={close}>
                      <Image src={item.image || '/icons/favicon.svg'} alt="" />
                      <span>{item.title}</span>
                    </Link>
                    <button type="button" aria-label={`Remove ${item.title}`} onClick={() => toggle(item.id)}>
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="drawer-empty">
                <Bookmark size={28} aria-hidden="true" />
                <p>Your collection is waiting.</p>
                <span>Save a place or journey to keep it close.</span>
                <Link className="text-link" to="/destinations" onClick={close}>
                  Explore destinations <ArrowRight size={15} />
                </Link>
              </div>
            )}
            <Link className="button button-dark drawer-cta" to="/plan-your-trip" onClick={close}>
              Plan a journey <ArrowRight size={16} />
            </Link>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function SearchDialog({ open, close }: { open: boolean; close: () => void }) {
  const [query, setQuery] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const previous = document.body.style.overflow;
    const returnFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('input')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      else keepFocusInside(event, panelRef.current);
    };
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', key);
      returnFocus?.focus();
    };
  }, [open, close]);
  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) {
      return [
        ...destinations.slice(0, 3).map((d) => ({ title: d.name, type: 'Destination', href: `/destinations/${d.slug}` })),
        ...packages.slice(0, 3).map((p) => ({ title: p.title, type: 'Journey', href: `/packages/${p.slug}` })),
      ];
    }
    return [
      ...destinations.map((d) => ({ title: d.name, search: `${d.name} ${d.country} ${d.region}`, type: 'Destination', href: `/destinations/${d.slug}` })),
      ...packages.map((p) => ({ title: p.title, search: `${p.title} ${p.country} ${p.summary} ${p.category}`, type: 'Journey', href: `/packages/${p.slug}` })),
      ...travelStyles.map((s) => ({ title: s.title, search: `${s.title} ${s.id} ${s.description}`, type: 'Travel style', href: `/experiences?style=${encodeURIComponent(s.id)}` })),
      ...articles.map((a) => ({ title: a.title, search: `${a.title} ${a.category} ${a.excerpt}`, type: 'Journal', href: `/journal/${a.slug}` })),
    ]
      .filter((x) => x.search.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="search-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Search Aurelia Journeys"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && close()}
        >
          <motion.div ref={panelRef} className="search-panel" variants={modalVariants} initial="hidden" animate="visible" exit="exit">
            <div className="search-line">
              <Search size={20} aria-hidden="true" />
              <input placeholder="Where would you like to go?" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search destinations, journeys and stories" />
              <button type="button" className="icon-button" onClick={close} aria-label="Close search">
                <X />
              </button>
            </div>
            <p className="eyebrow search-caption">{query ? 'SEARCH RESULTS' : 'A LITTLE INSPIRATION'}</p>
            <div className="search-results">
              {results.length ? (
                results.map((result, i) => (
                  <Link key={`${result.href}-${i}`} to={result.href} onClick={close}>
                    <span>{result.title}</span>
                    <small>{result.type}</small>
                    <ArrowRight size={16} />
                  </Link>
                ))
              ) : (
                <p className="muted">No journeys found. Try a destination, country or travel style.</p>
              )}
            </div>
            <span className="search-foot">
              Press <kbd>ESC</kbd> to close
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function PageTransition({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.main
      id="main-content"
      tabIndex={-1}
      initial={reduce ? false : { opacity: 0.92, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.28, ease: 'easeOut' }}
    >
      {children}
    </motion.main>
  );
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`eyebrow ${className}`}>{children}</span>;
}

export function SectionTitle({ eyebrow, title, copy, light = false }: { eyebrow?: string; title: ReactNode; copy?: string; light?: boolean }) {
  return (
    <div className={`section-title ${light ? 'light' : ''}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2>{title}</h2>
      {copy && <p>{copy}</p>}
    </div>
  );
}

export function ButtonLink({ to, children, variant = 'dark', className = '' }: { to: string; children: ReactNode; variant?: 'dark' | 'light' | 'outline' | 'gold'; className?: string }) {
  return (
    <Link className={`button button-${variant} ${className}`} to={to}>
      {children}
      <ArrowRight size={16} />
    </Link>
  );
}

export function PackageCard({ item, index = 0 }: { item: (typeof packages)[number]; index?: number }) {
  const wish = useWishlist();
  const id = `package:${item.slug}`;
  const active = wish.has(id);
  const dest = destinations.find((d) => d.id === item.destinationId);
  return (
    <motion.article className="package-card" whileHover={{ y: -5 }} transition={{ duration: 0.22 }}>
      <Link to={`/packages/${item.slug}`} className="package-image-link">
        <Image src={item.heroImage} alt={formatLocation(dest?.name || item.country, item.country)} className="package-image" loading={index < 2 ? 'eager' : 'lazy'} />
        <span className="image-shade" aria-hidden="true" />
        <span className="package-tag" aria-hidden="true">{item.category}</span>
      </Link>
      <button type="button" className={`save-button ${active ? 'is-saved' : ''}`} aria-label={active ? `Remove ${item.title} from saved journeys` : `Save ${item.title}`} aria-pressed={active} onClick={() => wish.toggle(id)}>
        <Heart size={17} fill={active ? 'currentColor' : 'none'} />
      </button>
      <div className="package-body">
        <span className="package-place">
          {item.country} <i>·</i> {item.durationNights} nights / {item.durationDays} days
        </span>
        <Link to={`/packages/${item.slug}`} className="package-title">
          {item.title}
        </Link>
        <p className="package-summary">{item.summary}</p>
        <div className="package-highlight-row">
          {item.highlights.slice(0, 2).map((tag) => (
            <span key={tag}>
              <Check size={12} aria-hidden="true" />
              {tag}
            </span>
          ))}
        </div>
        <div className="package-inclusions-strip" aria-label="Sample inclusions">
          {item.transferIncluded && <span><Car size={12} aria-hidden="true" /> Transfers</span>}
          {item.mealsIncluded && <span><UtensilsCrossed size={12} aria-hidden="true" /> {item.mealsIncluded}</span>}
          <span><Plane size={12} aria-hidden="true" /> {item.flightIncluded ? 'Flights incl.' : 'Flights excl.'}</span>
        </div>
        <div className="package-foot">
          <div>
            <small>ILLUSTRATIVE FROM</small>
            <strong>
              {formatINR(item.priceFromINR)} <small>/ person</small>
            </strong>
          </div>
          <Link to={`/packages/${item.slug}`} aria-label={`Explore ${item.title}`}>
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

export function DestinationCard({
  item,
  featured = false,
  number,
  showMeta = false,
}: {
  item: (typeof destinations)[number];
  featured?: boolean;
  number?: string;
  showMeta?: boolean;
}) {
  const wish = useWishlist();
  const id = `destination:${item.slug}`;
  const active = wish.has(id);
  const matchingPackages = showMeta ? packages.filter((p) => p.destinationId === item.id) : [];
  const startingPrice = matchingPackages.length ? Math.min(...matchingPackages.map((p) => p.priceFromINR)) : null;

  return (
    <article className={`destination-card ${featured ? 'destination-featured' : ''} ${showMeta ? 'has-catalog-meta' : ''}`}>
      <Link to={`/destinations/${item.slug}`} className="destination-link">
        <Image src={item.image} alt={formatLocation(item.name, item.country)} className="destination-image" />
        <span className="image-shade" aria-hidden="true" />
        <div className="destination-copy">
          {number && <span className="tile-number" aria-hidden="true">{number}</span>}
          <span className="destination-place">
            {item.domestic ? item.region : `${item.country} · ${item.region}`}
          </span>
          <h3>{item.name}</h3>
          <p>{item.tagline}</p>
          {showMeta && (
            <div className="destination-meta-row">
              <div className="destination-meta-primary">
                <span>{item.bestTime}</span>
                <span aria-hidden="true">·</span>
                <span>{item.duration}</span>
              </div>
              {startingPrice !== null && (
                <div className="destination-meta-secondary">
                  {matchingPackages.length} {matchingPackages.length === 1 ? 'journey' : 'journeys'} · From {formatINR(startingPrice)}
                </div>
              )}
            </div>
          )}
          <span className="destination-arrow" aria-hidden="true">
            <ArrowRight size={18} />
          </span>
        </div>
      </Link>
      <button type="button" className={`save-button destination-save ${active ? 'is-saved' : ''}`} aria-label={active ? `Remove ${item.name} from saved destinations` : `Save ${item.name}`} aria-pressed={active} onClick={() => wish.toggle(id)}>
        <Heart size={17} fill={active ? 'currentColor' : 'none'} />
      </button>
    </article>
  );
}

export function JournalCard({ article }: { article: (typeof articles)[number] }) {
  return (
    <article className="journal-card">
      <Link to={`/journal/${article.slug}`}>
        <div className="journal-image-wrap">
          <Image src={article.image} alt={article.title} className="journal-image" />
          <span className="journal-open" aria-hidden="true">
            <ArrowRight size={17} />
          </span>
        </div>
        <span className="journal-meta">
          {article.category} <i>·</i> {article.readingTime} min read
        </span>
        <h3>{article.title}</h3>
        <p>{article.excerpt}</p>
      </Link>
    </article>
  );
}

export function ScrollCue() {
  return (
    <a className="scroll-cue" href="#discover">
      <span>SCROLL TO DISCOVER</span>
      <ArrowDown size={15} />
    </a>
  );
}

export function EmptyState({ title, copy, reset }: { title: string; copy: string; reset?: () => void }) {
  return (
    <div className="empty-state">
      <Compass size={28} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{copy}</p>
      {reset && (
        <button type="button" className="text-link" onClick={reset}>
          Clear filters <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}
