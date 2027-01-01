import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type TouchEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, CalendarDays, Clock3, Compass, Pause, Play } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { articles, destinations, experienceCollections, isRecommendedMonth, packages, travelStyles } from '../data/travel';
import { imageVariants } from '../data/imageVariants';
import { formatLocation, MONTHS } from '../lib/filters';
import { DURATION, EASE_EDITORIAL } from '../lib/motion';
import { ButtonLink, DestinationCard, Eyebrow, Image, JournalCard, PackageCard, Reveal, SectionTitle, useSEO } from '../components/Shared';
import { Tabs } from '../components/ui';

const slides = [
  {
    title: 'Amalfi Coast',
    region: 'ITALY · 40° 37′ N  /  14° 36′ E',
    image: '/images/hero/amalfi-coast.jpg',
    copy: 'The art of taking the long way.',
  },
  {
    title: 'Bali',
    region: 'INDONESIA · 8° 20′ S  /  115° 05′ E',
    image: '/images/hero/bali-resort.jpg',
    copy: 'Let the island set the pace.',
  },
  {
    title: 'Swiss Alps',
    region: 'SWITZERLAND · 46° 57′ N  /  7° 27′ E',
    image: '/images/hero/swiss-alps.jpg',
    copy: 'Find your way to the open air.',
  },
  {
    title: 'Maldives',
    region: 'INDIAN OCEAN · 3° 12′ N  /  73° 13′ E',
    image: '/images/hero/maldives-overwater.jpg',
    copy: 'A little further from the everyday.',
  },
];

function Hero() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const slide = slides[active];

  const move = (direction: number) => setActive((value) => (value + direction + slides.length) % slides.length);

  useEffect(() => {
    if (paused || reduce) return;
    const timer = window.setInterval(() => {
      setActive((value) => (value + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [paused, reduce]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      move(-1);
    }
  }

  function onTouchStart(event: TouchEvent<HTMLElement>) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }

  function onTouchEnd(event: TouchEvent<HTMLElement>) {
    if (touchStartX.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 48) move(delta < 0 ? 1 : -1);
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const query = new URLSearchParams();
    for (const field of ['destination', 'month', 'style', 'budget']) {
      const value = String(form.get(field) || '').trim();
      if (value) query.set(field, value);
    }
    const qs = query.toString();
    navigate(qs ? `/packages?${qs}` : '/packages');
  }

  return (
    <section
      className="home-hero"
      aria-label="Featured destinations"
      aria-roledescription="carousel"
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <AnimatePresence mode="sync">
        {!failedImages[slide.image] ? (
          <motion.img
            key={slide.image}
            src={slide.image}
            srcSet={imageVariants[slide.image]?.srcSet}
            sizes="100vw"
            width={imageVariants[slide.image]?.width}
            height={imageVariants[slide.image]?.height}
            alt={`${slide.title} at golden hour — ${slide.copy}`}
            className="hero-backdrop"
            loading="eager"
            decoding="async"
            fetchPriority={active === 0 ? 'high' : 'auto'}
            onError={() => setFailedImages((prev) => ({ ...prev, [slide.image]: true }))}
            initial={reduce ? false : { opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : DURATION.heroCrossfade, ease: EASE_EDITORIAL }}
          />
        ) : (
          <div key={`fallback-${active}`} className="hero-fallback-bg" aria-hidden="true" />
        )}
      </AnimatePresence>
      <div className="hero-overlay" aria-hidden="true" />

      <div className="hero-content">
        <Eyebrow className="hero-eyebrow">THE ART OF EXTRAORDINARY TRAVEL</Eyebrow>
        <h1>
          The world is yours<br />
          to <em>discover.</em>
        </h1>
        <p className="hero-subtitle">
          Thoughtfully crafted journeys to remarkable places.<br className="desktop-break" /> Experiences designed entirely around you.
        </p>
        <div className="hero-ctas">
          <ButtonLink to="/packages" variant="gold">Explore journeys</ButtonLink>
          <Link to="/plan-your-trip" className="hero-text-link">
            Plan my escape <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <div className="hero-meta-bar">
        <div className="hero-location" aria-live="polite">
          <span className="hero-location-line" aria-hidden="true" />
          <div>
            <small>NOW DISCOVERING</small>
            <strong>{slide.title}</strong>
            <span>{slide.region}</span>
          </div>
        </div>
        <a href="#discover" className="hero-scroll">
          <span>SCROLL TO DISCOVER</span>
          <ArrowDown size={16} />
        </a>
        <div className="hero-controls">
          <button type="button" onClick={() => move(-1)} aria-label="Previous destination">
            <ArrowLeft />
          </button>
          <div className="hero-dots" role="tablist" aria-label="Choose slide">
            {slides.map((item, idx) => (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={idx === active}
                aria-label={`Slide ${idx + 1}: ${item.title}`}
                className={idx === active ? 'is-active' : undefined}
                onClick={() => setActive(idx)}
              />
            ))}
          </div>
          <span className="hero-counter">
            <b>0{active + 1}</b> <i>/</i> 0{slides.length}
          </span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
            aria-pressed={paused}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next destination">
            <ArrowRight />
          </button>
        </div>
      </div>

      <form className="journey-finder" onSubmit={search} aria-label="Find a journey">
        <label className="finder-destination">
          <span>WHERE TO?</span>
          <select name="destination" defaultValue="">
            <option value="">Choose a destination</option>
            {destinations.map((d) => (
              <option value={d.id} key={d.id}>
                {formatLocation(d.name, d.country)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>WHEN?</span>
          <select name="month" defaultValue="">
            <option value="">Anytime</option>
            {MONTHS.map((x) => (
              <option value={x} key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          <span>TRAVEL STYLE</span>
          <select name="style" defaultValue="">
            <option value="">Any style</option>
            {travelStyles.map((s) => (
              <option value={s.id} key={s.id}>{s.title}</option>
            ))}
          </select>
        </label>
        <label>
          <span>YOUR BUDGET</span>
          <select name="budget" defaultValue="">
            <option value="">Any budget</option>
            <option value="under-100k">Under ₹1 lakh</option>
            <option value="100k-200k">₹1–2 lakh</option>
            <option value="over-200k">Over ₹2 lakh</option>
          </select>
        </label>
        <button type="submit">
          Find my journey <ArrowRight size={17} />
        </button>
      </form>
    </section>
  );
}

function Intro() {
  return (
    <section className="intro-section section-pad" id="discover">
      <div className="intro-number">01 <span>—</span> THE AURELIA WAY</div>
      <Reveal className="intro-grid">
        <h2>Not just places.<br /><em>Stories worth living.</em></h2>
        <div className="intro-copy">
          <Eyebrow>A WORLD BEYOND THE ORDINARY</Eyebrow>
          <p>Some journeys change the way a place feels. We bring together thoughtful stays, local perspectives and the small details that make a trip unmistakably yours.</p>
          <Link to="/about" className="text-link">The Aurelia philosophy <ArrowRight size={16} /></Link>
        </div>
      </Reveal>
    </section>
  );
}

function ExploreWorld() {
  const by = (slug: string) => destinations.find((d) => d.slug === slug)!;
  const featured = {
    ...by('italy'),
    image: '/images/destinations/italy.jpg',
  };
  const bali = {
    ...by('bali'),
    image: '/images/editorial/ubud-terraces.jpg',
  };
  const japan = {
    ...by('japan'),
    image: '/images/editorial/tokyo-evening.jpg',
  };
  const santorini = by('santorini');
  return (
    <section className="world-section section-pad">
      <div className="section-heading-row">
        <SectionTitle eyebrow="A WORLD OF POSSIBILITIES" title={<>Where will wonder<br /><em>take you?</em></>} />
        <Link to="/destinations" className="text-link">View all destinations <ArrowRight size={16} /></Link>
      </div>
      <div className="editorial-grid">
        <DestinationCard item={featured} featured number="01" />
        <div className="editorial-stack">
          <DestinationCard item={bali} number="02" />
          <DestinationCard item={japan} number="03" />
        </div>
        <DestinationCard item={santorini} number="04" />
      </div>
      <div className="world-caption">
        <span>PLACES THAT STAY WITH YOU</span>
        <span>{destinations.length} DESTINATIONS · ENDLESS WAYS TO SEE THEM</span>
      </div>
    </section>
  );
}

function FeaturedJourneys() {
  const picks = packages.filter((x) => x.featured).slice(0, 4);
  return (
    <section className="featured-section section-pad">
      <div className="section-heading-row">
        <SectionTitle eyebrow="THE AURELIA COLLECTION" title={<>Journeys worth<br /><em>remembering.</em></>} />
        <p className="section-aside">Personal, considered itineraries. A beautiful starting point, ready to be made your own.</p>
      </div>
      <div className="package-grid">
        {picks.map((p, i) => <PackageCard key={p.id} item={p} index={i} />)}
      </div>
      <p className="pricing-note"><i /> Sample itinerary and indicative pricing. Final quotation subject to availability.</p>
      <div className="center-cta">
        <ButtonLink to="/packages" variant="outline">Explore all {packages.length} journeys</ButtonLink>
      </div>
    </section>
  );
}

function TravelYourWay() {
  return (
    <section className="style-section">
      <div className="style-intro section-pad">
        <div>
          <Eyebrow>MADE FOR THE WAY YOU WANT TO FEEL</Eyebrow>
          <h2>Travel<br /><em>your way.</em></h2>
        </div>
        <p>Perhaps it’s a table for two. A trail that takes you higher. Or simply the luxury of nowhere to be. Begin with what moves you.</p>
      </div>
      <div className="style-grid">
        {experienceCollections.map((style, i) => (
          <Link className={`style-tile style-tile-${i + 1}`} to={`/packages?style=${encodeURIComponent(style.id)}`} key={style.id}>
            <Image src={style.image} alt="" />
            <span className="image-shade" aria-hidden="true" />
            <div>
              <small>0{i + 1} · EXPLORE</small>
              <h3>{style.title}</h3>
              <p>{style.description}</p>
              <span className="style-arrow" aria-hidden="true"><ArrowRight size={18} /></span>
            </div>
          </Link>
        ))}
      </div>
      <div className="style-foot">
        <span>FIND YOUR TRAVEL RHYTHM</span>
        <ButtonLink to="/experiences" variant="outline">Explore experiences</ButtonLink>
      </div>
    </section>
  );
}

function CinematicFeature() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
  const imageY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['-6%', '6%']);

  return (
    <section className="cinematic-feature" ref={sectionRef}>
      <motion.img
        src="/images/editorial/swiss-valley.jpg"
        alt="A tranquil alpine valley in Switzerland at soft dusk"
        style={{ y: imageY }}
        loading="lazy"
        decoding="async"
      />
      <div className="cinematic-shade" aria-hidden="true" />
      <Reveal className="cinematic-copy">
        <Eyebrow>A JOURNEY INTO THE OPEN</Eyebrow>
        <h2>Some journeys<br />stay with you <em>forever.</em></h2>
        <p className="cinematic-note">Lakeside air, unhurried alpine walks and scenic valleys designed to be savoured slowly.</p>
        <ButtonLink to="/destinations/switzerland" variant="gold">Explore Switzerland</ButtonLink>
      </Reveal>
      <span className="cinematic-coordinate">46° 35′ N · 7° 54′ E</span>
    </section>
  );
}

function Bespoke() {
  return (
    <section className="bespoke-section section-pad">
      <div className="bespoke-photo">
        <Image src="/images/editorial/bali-morning.jpg" sizes="(max-width: 960px) 100vw, 55vw" alt="A sunlit timber pavilion overlooking a misty valley" />
        <span className="photo-index">AURELIA JOURNEYS · BESPOKE PLANNING</span>
      </div>
      <div className="bespoke-copy">
        <Eyebrow>TRAVEL, TAILORED TO YOU</Eyebrow>
        <h2>Your journey.<br /><em>Beautifully personal.</em></h2>
        <p>Tell us what inspires you. We’ll help shape a structured brief that feels entirely yours, one considered detail at a time.</p>
        <div className="journey-steps">
          {[
            'Choose your destination',
            'Share your travel preferences',
            'Review your tailored brief',
            'Shape the final journey',
          ].map((x, i) => (
            <div key={x}>
              <span>0{i + 1}</span>
              <p>{x}</p>
              <i aria-hidden="true">{i < 3 && <ArrowRight size={14} />}</i>
            </div>
          ))}
        </div>
        <div className="bespoke-actions">
          <ButtonLink to="/plan-your-trip" variant="dark">Design my journey</ButtonLink>
          <Link to="/contact" className="text-link">Ask a question <ArrowRight size={15} /></Link>
        </div>
        <small className="bespoke-fine">Demonstration planner: submissions require the connected enquiry API; no consultant notification is sent yet.</small>
      </div>
    </section>
  );
}

const seasonalTabs = [
  { id: 'winter', label: 'Winter', month: 'December', copy: 'Snowy alpine stillness, crisp desert evenings and winter light across historic valleys.' },
  { id: 'spring', label: 'Spring', month: 'April', copy: 'Blossom trails, shoulder-season coastlines and generous daylight before peak crowds.' },
  { id: 'summer', label: 'Summer', month: 'July', copy: 'High-altitude passes, emerald inland terraces and sunlit mountain lakes.' },
  { id: 'autumn', label: 'Autumn', month: 'October', copy: 'Warm canal evenings, harvest tables and golden island calm across the shoulder months.' },
] as const;

function SeasonalCollection() {
  const [seasonId, setSeasonId] = useState<string>('winter');
  const current = seasonalTabs.find((s) => s.id === seasonId) || seasonalTabs[0];
  const matches = destinations.filter((d) => isRecommendedMonth(d.bestTime, current.month)).slice(0, 4);

  return (
    <section className="winter-section section-pad">
      <div className="winter-head">
        <div>
          <Eyebrow>SEASONAL RECOMMENDATIONS</Eyebrow>
          <h2>Follow the<br /><em>right season.</em></h2>
        </div>
        <p>{current.copy}</p>
      </div>
      <div className="season-tabs-wrap">
        <Tabs
          label="Seasonal recommendations"
          activeId={seasonId}
          onChange={setSeasonId}
          tabs={seasonalTabs.map((t) => ({ id: t.id, label: t.label }))}
        />
      </div>
      <div className="winter-grid">
        {matches.map((d, i) => (
          <Link key={d.id} to={`/destinations/${d.slug}`} className="winter-place">
            <span>0{i + 1}</span>
            <strong>{d.name}</strong>
            <small>{d.bestTime} · {d.duration}</small>
            <ArrowRight size={15} />
          </Link>
        ))}
      </div>
      <Link className="text-link" to={`/packages?month=${encodeURIComponent(current.month)}`}>
        Explore {current.label.toLowerCase()} journeys ({current.month}) <ArrowRight size={16} />
      </Link>
    </section>
  );
}

function JapanSpotlight() {
  const japan = destinations.find((d) => d.id === 'japan')!;
  return (
    <section className="spotlight-section">
      <div className="spotlight-photo">
        <Image src="/images/editorial/kyoto-courtyard.jpg" sizes="(max-width: 960px) 100vw, 55vw" alt="A serene wooden ryokan courtyard and lantern path in Kyoto" />
        <span className="image-shade" aria-hidden="true" />
      </div>
      <div className="spotlight-copy">
        <Eyebrow>DESTINATION SPOTLIGHT · 35° 00′ N</Eyebrow>
        <h2>Japan</h2>
        <p className="spotlight-subtitle">Where tradition<br />meets <em>wonder.</em></p>
        <p>From a Kyoto temple before the city wakes to Tokyo after dark, Japan reveals a new perspective at every turn.</p>
        <div className="spotlight-meta">
          <span><CalendarDays size={14} aria-hidden="true" /> {japan.bestTime}</span>
          <span><Clock3 size={14} aria-hidden="true" /> {japan.duration}</span>
        </div>
        <div className="spotlight-tags">
          {japan.experiences.map((exp) => <span key={exp}>{exp}</span>)}
        </div>
        <ButtonLink to="/destinations/japan" variant="dark">Discover Japan</ButtonLink>
      </div>
    </section>
  );
}

function Difference() {
  const items = [
    ['01', 'Personally curated', 'We listen first, then bring together places and experiences that suit the way you travel.'],
    ['02', 'Handpicked stays', 'Thoughtful addresses chosen for character, comfort and a real connection to place.'],
    ['03', 'Seamless planning', 'Clear guidance and a considered itinerary, with the little logistics thoughtfully outlined.'],
    ['04', 'Thoughtful experiences', 'Meaningful encounters shaped around curiosity, pacing and respect for place.'],
  ];
  return (
    <section className="difference-section section-pad">
      <div className="difference-heading">
        <Eyebrow>THE AURELIA DIFFERENCE</Eyebrow>
        <h2>Well travelled.<br /><em>Well considered.</em></h2>
        <p className="difference-disclosure">
          Original demonstration brand. Verified client stories, specialist profiles and partner credentials will appear here upon launch.
        </p>
      </div>
      <div className="pillar-grid">
        {items.map(([n, title, copy]) => (
          <Reveal className="pillar" key={title}>
            <span>{n}</span>
            <div className="pillar-icon" aria-hidden="true"><Compass size={19} /></div>
            <h3>{title}</h3>
            <p>{copy}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function JournalSection() {
  // Showcase three articles whose authentic covers do not repeat Featured Journeys or Travel Styles
  const featuredSlugs = ['kashmir-in-the-morning', 'the-quiet-side-of-paris', 'kerala-waterways'];
  const picks = featuredSlugs
    .map((slug) => articles.find((a) => a.slug === slug))
    .filter((a): a is (typeof articles)[number] => Boolean(a));
  return (
    <section className="journal-section section-pad">
      <div className="section-heading-row">
        <SectionTitle eyebrow="NOTES FROM THE ROAD" title={<>The world,<br /><em>in the details.</em></>} />
        <Link to="/journal" className="text-link">View all stories <ArrowRight size={16} /></Link>
      </div>
      <div className="journal-grid">
        {picks.map((article) => <JournalCard article={article} key={article.slug} />)}
      </div>
    </section>
  );
}

function EnquiryCallout() {
  return (
    <section className="enquiry-callout">
      <div className="callout-orbit" aria-hidden="true" />
      <div>
        <Eyebrow>A GOOD PLACE TO BEGIN</Eyebrow>
        <h2>Your next great story<br /><em>begins here.</em></h2>
        <p>Tell us a little about the journey you have in mind. We’ll help you shape the rest.</p>
        <div className="callout-ctas">
          <ButtonLink to="/plan-your-trip" variant="gold">Plan your trip</ButtonLink>
          <ButtonLink to="/contact" variant="light">Start an enquiry</ButtonLink>
        </div>
      </div>
      <span className="callout-mark" aria-hidden="true">A · J</span>
    </section>
  );
}

export default function Home() {
  useSEO(
    'Beyond destinations. Into extraordinary.',
    'Thoughtfully crafted journeys to remarkable places. Explore the world through experiences designed entirely around you.',
  );
  return (
    <>
      <Hero />
      <Intro />
      <ExploreWorld />
      <FeaturedJourneys />
      <TravelYourWay />
      <CinematicFeature />
      <Bespoke />
      <SeasonalCollection />
      <JapanSpotlight />
      <Difference />
      <JournalSection />
      <EnquiryCallout />
    </>
  );
}
