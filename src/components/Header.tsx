import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown, Heart, Menu, Search, X } from 'lucide-react';
import { destinations, formatINR, packages, travelStyles } from '../data/travel';
import { safeDestinationHref } from '../lib/filters';
import { modalVariants } from '../lib/motion';
import { Brand, Image, keepFocusInside, SearchDialog, useWishlist } from './Shared';

type MegaMenuKey = 'destinations' | 'journeys' | null;

const indiaDestinations = destinations.filter((d) => d.domestic);
const internationalDestinations = destinations.filter((d) => !d.domestic);
const featuredPackages = packages.filter((p) => p.featured).slice(0, 4);
const featuredDestination = destinations.find((d) => d.id === 'santorini') || destinations[0];

export function Header() {
  const [scrolled, setScrolled] = useState(window.scrollY > 40 || window.location.pathname !== '/');
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [activeMega, setActiveMega] = useState<MegaMenuKey>(null);
  const [mobileExpanded, setMobileExpanded] = useState<MegaMenuKey>(null);
  const location = useLocation();
  const wishlist = useWishlist();
  const reduce = useReducedMotion();
  const headerRef = useRef<HTMLElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const lastHoverOpenRef = useRef<number>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40 || location.pathname !== '/');
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  useEffect(() => {
    setMenu(false);
    setSearch(false);
    setActiveMega(null);
    setMobileExpanded(null);
    if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!activeMega) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveMega(null);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setActiveMega(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [activeMega]);

  useEffect(() => {
    if (!menu) return;
    const old = document.body.style.overflow;
    const returnFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    mobileNavRef.current?.querySelector<HTMLElement>('button')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(false);
      else keepFocusInside(event, mobileNavRef.current);
    };
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener('keydown', key);
      returnFocus?.focus();
    };
  }, [menu]);

  const scheduleClose = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setActiveMega(null), 160);
  };
  const cancelClose = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };
  const openMega = (key: MegaMenuKey) => {
    cancelClose();
    if (activeMega !== key) lastHoverOpenRef.current = Date.now();
    setActiveMega(key);
  };
  const toggleMega = (key: Exclude<MegaMenuKey, null>) => {
    cancelClose();
    setActiveMega((cur) => {
      if (cur === key && Date.now() - lastHoverOpenRef.current < 350) return cur;
      return cur === key ? null : key;
    });
  };

  const solidHeader = scrolled || activeMega !== null;

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header
        ref={headerRef}
        className={`site-header ${solidHeader ? 'is-scrolled' : ''} ${activeMega ? 'has-mega' : ''}`}
        onMouseLeave={scheduleClose}
      >
        <div className="nav-inner">
          <Brand light={!solidHeader} />
          <nav className="desktop-nav" aria-label="Main navigation">
            <div className="nav-mega-trigger" onMouseEnter={() => openMega('destinations')}>
              <NavLink to="/destinations" className={activeMega === 'destinations' ? 'is-open' : undefined}>
                Destinations
              </NavLink>
              <button
                type="button"
                className="mega-chevron"
                aria-label="Toggle destinations menu"
                aria-expanded={activeMega === 'destinations'}
                aria-controls="mega-destinations"
                onClick={() => toggleMega('destinations')}
              >
                <ChevronDown size={13} aria-hidden="true" />
              </button>
            </div>
            <div className="nav-mega-trigger" onMouseEnter={() => openMega('journeys')}>
              <NavLink to="/packages" className={activeMega === 'journeys' ? 'is-open' : undefined}>
                Journeys
              </NavLink>
              <button
                type="button"
                className="mega-chevron"
                aria-label="Toggle journeys menu"
                aria-expanded={activeMega === 'journeys'}
                aria-controls="mega-journeys"
                onClick={() => toggleMega('journeys')}
              >
                <ChevronDown size={13} aria-hidden="true" />
              </button>
            </div>
            <NavLink to="/experiences" onMouseEnter={() => setActiveMega(null)}>Experiences</NavLink>
            <NavLink to="/about" onMouseEnter={() => setActiveMega(null)}>Our story</NavLink>
            <NavLink to="/journal" onMouseEnter={() => setActiveMega(null)}>Journal</NavLink>
            <NavLink to="/demo-login" onMouseEnter={() => setActiveMega(null)}>Admin Demo</NavLink>
          </nav>
          <div className="nav-actions">
            <button type="button" className="header-icon" onClick={() => setSearch(true)} aria-label="Search">
              <Search size={19} />
            </button>
            <button
              type="button"
              className="header-icon wishlist-nav"
              onClick={wishlist.open}
              aria-label={`Saved journeys${wishlist.saved.length ? `, ${wishlist.saved.length} saved` : ''}`}
            >
              <Heart size={19} />
              {wishlist.saved.length > 0 && <i>{wishlist.saved.length}</i>}
            </button>
            <Link to="/plan-your-trip" className="nav-plan">
              Plan your trip <ArrowRight size={15} />
            </Link>
            <button
              type="button"
              className="mobile-menu-button"
              onClick={() => setMenu(true)}
              aria-label="Open navigation"
              aria-expanded={menu}
            >
              <Menu />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {activeMega === 'destinations' && (
            <motion.div
              id="mega-destinations"
              className="mega-panel"
              role="region"
              aria-label="Destinations directory"
              onMouseEnter={cancelClose}
              variants={reduce ? undefined : modalVariants}
              initial={reduce ? false : 'hidden'}
              animate="visible"
              exit="exit"
            >
              <div className="mega-inner mega-destinations-grid">
                <div className="mega-col">
                  <span className="eyebrow">INTERNATIONAL ({internationalDestinations.length})</span>
                  <div className="mega-link-grid">
                    {internationalDestinations.map((d) => (
                      <Link key={d.id} to={`/destinations/${d.slug}`} onClick={() => setActiveMega(null)}>
                        <span>{d.name}</span>
                        <small>{d.region}</small>
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="mega-col">
                  <span className="eyebrow">INDIA ({indiaDestinations.length})</span>
                  <div className="mega-link-grid">
                    {indiaDestinations.map((d) => (
                      <Link key={d.id} to={`/destinations/${d.slug}`} onClick={() => setActiveMega(null)}>
                        <span>{d.name}</span>
                        <small>{d.region}</small>
                      </Link>
                    ))}
                  </div>
                  <Link className="text-link mega-all-link" to="/destinations" onClick={() => setActiveMega(null)}>
                    Explore all {destinations.length} destinations <ArrowRight size={14} />
                  </Link>
                </div>
                <Link className="mega-feature" to={`/destinations/${featuredDestination.slug}`} onClick={() => setActiveMega(null)}>
                  <div className="mega-feature-media">
                    <Image src={featuredDestination.image} alt={featuredDestination.name} loading="eager" />
                    <span className="image-shade" aria-hidden="true" />
                  </div>
                  <div className="mega-feature-copy">
                    <span className="eyebrow">FEATURED DESTINATION</span>
                    <strong>{featuredDestination.name}, {featuredDestination.country}</strong>
                    <small>{featuredDestination.bestTime} · {featuredDestination.duration}</small>
                  </div>
                </Link>
              </div>
            </motion.div>
          )}
          {activeMega === 'journeys' && (
            <motion.div
              id="mega-journeys"
              className="mega-panel"
              role="region"
              aria-label="Journeys directory"
              onMouseEnter={cancelClose}
              variants={reduce ? undefined : modalVariants}
              initial={reduce ? false : 'hidden'}
              animate="visible"
              exit="exit"
            >
              <div className="mega-inner mega-journeys-grid">
                <div className="mega-col">
                  <span className="eyebrow">BY TRAVEL STYLE</span>
                  <div className="mega-link-grid">
                    {travelStyles.map((s) => (
                      <Link key={s.id} to={`/packages?style=${encodeURIComponent(s.id)}`} onClick={() => setActiveMega(null)}>
                        <span>{s.title}</span>
                        <small>{s.id}</small>
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="mega-col">
                  <span className="eyebrow">SIGNATURE JOURNEYS</span>
                  <div className="mega-package-list">
                    {featuredPackages.map((p) => (
                      <Link key={p.id} to={`/packages/${p.slug}`} onClick={() => setActiveMega(null)}>
                        <strong>{p.title}</strong>
                        <small>{p.durationNights}N / {p.durationDays}D · From {formatINR(p.priceFromINR)}</small>
                      </Link>
                    ))}
                  </div>
                  <Link className="text-link mega-all-link" to="/packages" onClick={() => setActiveMega(null)}>
                    Explore all {packages.length} journeys <ArrowRight size={14} />
                  </Link>
                </div>
                <div className="mega-callout">
                  <span className="eyebrow">BESPOKE PLANNING</span>
                  <strong>Prefer a journey shaped around you?</strong>
                  <p>Start with your destinations, travel month and pace to build a tailored brief.</p>
                  <Link className="button button-gold" to="/plan-your-trip" onClick={() => setActiveMega(null)}>
                    Plan your trip <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div
            ref={mobileNavRef}
            className="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="mobile-nav-head">
              <Brand light />
              <button type="button" className="icon-button light-icon" aria-label="Close navigation" onClick={() => setMenu(false)}>
                <X />
              </button>
            </div>
            <nav className="mobile-nav-scroll">
              <div className="mobile-accordion">
                <div className="mobile-accordion-row">
                  <Link to="/destinations" onClick={() => setMenu(false)}>Destinations</Link>
                  <button
                    type="button"
                    aria-label="Expand destinations"
                    aria-expanded={mobileExpanded === 'destinations'}
                    onClick={() => setMobileExpanded((v) => (v === 'destinations' ? null : 'destinations'))}
                  >
                    <ChevronDown size={20} className={mobileExpanded === 'destinations' ? 'is-rotated' : ''} />
                  </button>
                </div>
                {mobileExpanded === 'destinations' && (
                  <div className="mobile-sublinks">
                    <span className="mobile-subhead">International</span>
                    {internationalDestinations.slice(0, 8).map((d) => (
                      <Link key={d.id} to={`/destinations/${d.slug}`} onClick={() => setMenu(false)}>{d.name}</Link>
                    ))}
                    <span className="mobile-subhead">India</span>
                    {indiaDestinations.map((d) => (
                      <Link key={d.id} to={`/destinations/${d.slug}`} onClick={() => setMenu(false)}>{d.name}</Link>
                    ))}
                    <Link className="mobile-suball" to="/destinations" onClick={() => setMenu(false)}>
                      View all {destinations.length} destinations <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </div>

              <div className="mobile-accordion">
                <div className="mobile-accordion-row">
                  <Link to="/packages" onClick={() => setMenu(false)}>Journeys</Link>
                  <button
                    type="button"
                    aria-label="Expand journeys"
                    aria-expanded={mobileExpanded === 'journeys'}
                    onClick={() => setMobileExpanded((v) => (v === 'journeys' ? null : 'journeys'))}
                  >
                    <ChevronDown size={20} className={mobileExpanded === 'journeys' ? 'is-rotated' : ''} />
                  </button>
                </div>
                {mobileExpanded === 'journeys' && (
                  <div className="mobile-sublinks">
                    {travelStyles.map((s) => (
                      <Link key={s.id} to={`/packages?style=${encodeURIComponent(s.id)}`} onClick={() => setMenu(false)}>{s.title}</Link>
                    ))}
                    <Link className="mobile-suball" to={safeDestinationHref('bali')} onClick={() => setMenu(false)}>
                      Explore all {packages.length} journeys <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </div>

              {[
                ['Experiences', '/experiences'],
                ['Our story', '/about'],
                ['Journal', '/journal'],
                ['Contact', '/contact'],
                ['Explore Admin Demo', '/demo-login'],
              ].map(([label, href]) => (
                <Link key={href} className="mobile-flat-link" to={href} onClick={() => setMenu(false)}>
                  {label}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ))}
            </nav>
            <div className="mobile-nav-bottom">
              <button type="button" onClick={() => { setMenu(false); setSearch(true); }}>
                <Search size={18} /> Search the collection
              </button>
              <button type="button" onClick={() => { setMenu(false); wishlist.open(); }}>
                <Heart size={18} /> Saved journeys ({wishlist.saved.length})
              </button>
              <Link className="button button-gold" to="/plan-your-trip" onClick={() => setMenu(false)}>
                Design my journey <ArrowRight size={16} />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <SearchDialog open={search} close={() => setSearch(false)} />
    </>
  );
}
