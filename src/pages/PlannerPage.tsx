import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { destinations, formatINR, getPackage, packages } from '../data/travel';
import { submitItinerary } from '../lib/api';
import type { EnquiryPayload } from '../lib/api';
import {
  getCurrentMonthISO,
  normalizeDestinationParam,
  PLANNER_DATE_FLEXIBILITY,
  PLANNER_DURATIONS,
  PLANNER_OCCASIONS,
  pluralize,
} from '../lib/filters';
import {
  clearPlannerDraft,
  getBudgetBoundsFromLabel,
  getPlannerMatchingPackages,
  loadPlannerDraft,
  PLANNER_CONTACT_METHODS,
  PLANNER_CONTACT_TIMES,
  PLANNER_EXTENDED_BUDGETS,
  PLANNER_GROUP_TYPES,
  PLANNER_INITIAL,
  PLANNER_MOODS,
  PLANNER_PACES,
  PLANNER_STAY_STYLES,
  serializePlannerDraft,
  UNDECIDED_DESTINATION,
  validatePlannerStep,
  type PlannerData,
  type PlannerGroupType,
} from '../lib/planner';
import { ButtonLink, Eyebrow, Image, useSEO } from '../components/Shared';
import { Breadcrumb, useToast } from '../components/ui';

const STEPS = ['Where', 'When', 'Who', 'How', 'Budget', 'Notes', 'Contact', 'Review'] as const;
const NOTE_CHIPS = [
  'Quiet boutique stays',
  'Vegetarian-friendly dining',
  'Step-free or minimal stairs',
  'Early morning photography light',
  'Relaxed pace between cities',
];

const GROUP_DEFAULTS: Record<PlannerGroupType, { adults: number; children: number }> = {
  Solo: { adults: 1, children: 0 },
  Couple: { adults: 2, children: 0 },
  Family: { adults: 2, children: 2 },
  Friends: { adults: 4, children: 0 },
  Group: { adults: 6, children: 0 },
};

export default function PlannerPage() {
  useSEO(
    'Design your journey',
    'Share your destinations, travel month, pace and preferences to start a tailored consultation request with Aurelia Journeys.',
    { image: '/images/editorial/ubud-terraces.jpg' },
  );

  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const reduce = useReducedMotion();
  const minMonth = getCurrentMonthISO();

  const initialDraft = useMemo(() => {
    const loaded = loadPlannerDraft(destinations);
    const pkgParam = params.get('package');
    const matchedPkg = pkgParam ? getPackage(pkgParam) : undefined;
    const rawDestParam = params.get('destination') || matchedPkg?.destinationId || '';
    const canonicalDestId = normalizeDestinationParam(rawDestParam, destinations);
    if (canonicalDestId) {
      const destObj = destinations.find((d) => d.id === canonicalDestId);
      if (destObj) {
        const cleaned = loaded.data.destinations.filter((x) => x !== UNDECIDED_DESTINATION);
        const merged = cleaned.includes(destObj.name) ? cleaned : [...cleaned, destObj.name];
        return {
          ...loaded,
          step: 0,
          data: {
            ...loaded.data,
            destinations: merged,
            styles: matchedPkg && !loaded.data.styles.length ? matchedPkg.travelStyles.slice(0, 3) : loaded.data.styles,
          },
          packageTitle: matchedPkg?.title || '',
        };
      }
    }
    return { ...loaded, packageTitle: matchedPkg?.title || '' };
    // Read initial query context once on mount so user toggles aren't overwritten
  }, []);

  const [step, setStep] = useState<number>(initialDraft.step);
  const [maxReachedStep, setMaxReachedStep] = useState<number>(initialDraft.maxReachedStep);
  const [data, setData] = useState<PlannerData>(initialDraft.data);
  const [restoredNotice, setRestoredNotice] = useState(initialDraft.restored);
  const [destSearch, setDestSearch] = useState('');
  const [destKind, setDestKind] = useState<'All' | 'International' | 'India'>('All');
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [sending, setSending] = useState(false);
  const submittingRef = useRef(false);
  const cardRef = useRef<HTMLElement>(null);

  // Persist non-PII travel preferences with version + timestamp
  useEffect(() => {
    if (result) return;
    try {
      localStorage.setItem('aurelia-trip-draft', serializePlannerDraft(step, maxReachedStep, data));
    } catch {
      // Ignore storage errors
    }
  }, [step, maxReachedStep, data, result]);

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

  const toggleDestination = (name: string) => {
    setError('');
    setData((d) => {
      if (name === UNDECIDED_DESTINATION) {
        return {
          ...d,
          destinations: d.destinations.includes(UNDECIDED_DESTINATION) ? [] : [UNDECIDED_DESTINATION],
        };
      }
      const withoutUndecided = d.destinations.filter((x) => x !== UNDECIDED_DESTINATION);
      return {
        ...d,
        destinations: withoutUndecided.includes(name)
          ? withoutUndecided.filter((x) => x !== name)
          : [...withoutUndecided, name],
      };
    });
  };

  const toggleMood = (mood: string) => {
    setError('');
    setData((d) => ({
      ...d,
      styles: d.styles.includes(mood) ? d.styles.filter((x) => x !== mood) : [...d.styles, mood],
    }));
  };

  const handleGroupPick = (group: PlannerGroupType) => {
    const def = GROUP_DEFAULTS[group];
    setError('');
    setData((d) => ({ ...d, groupType: group, adults: def.adults, children: def.children }));
  };

  const handleStartOver = () => {
    clearPlannerDraft();
    setData({ ...PLANNER_INITIAL });
    setStep(0);
    setMaxReachedStep(0);
    setRestoredNotice(false);
    setError('');
    toast.notify('Draft cleared — starting fresh', 'info');
  };

  const next = () => {
    const msg = validatePlannerStep(step, data);
    if (msg) return setError(msg);
    goToStep(Math.min(7, step + 1));
  };

  const back = () => goToStep(Math.max(0, step - 1));

  const visibleDestinations = useMemo(() => {
    const q = destSearch.trim().toLowerCase();
    return destinations.filter(
      (d) =>
        (destKind === 'All' || (destKind === 'India' && d.domestic) || (destKind === 'International' && !d.domestic)) &&
        (!q || `${d.name} ${d.country} ${d.region}`.toLowerCase().includes(q)),
    );
  }, [destSearch, destKind]);

  const matchingPackages = useMemo(
    () => getPlannerMatchingPackages(data, packages, destinations, 3),
    [data],
  );

  async function submit() {
    if (submittingRef.current) return;
    for (const s of [0, 1, 2, 4, 5, 6]) {
      const msg = validatePlannerStep(s, data);
      if (msg) {
        setStep(s);
        return setError(msg);
      }
    }

    submittingRef.current = true;
    setError('');
    setSending(true);
    try {
      const [budgetMin, budgetMax] = getBudgetBoundsFromLabel(data.budget);
      const summaryLines = [
        initialDraft.packageTitle ? `Reference package: ${initialDraft.packageTitle}` : '',
        `Traveller group: ${data.groupType}`,
        `Occasion: ${data.occasion || 'General vacation'}`,
        `Flexibility: ${data.monthUndecided ? 'Still deciding on dates' : data.dateFlexibility}`,
        `Duration: ${data.travelDuration || 'Flexible'}`,
        data.pace ? `Pace: ${data.pace}` : '',
        data.stayStyle ? `Stay preference: ${data.stayStyle}` : '',
        `Budget: ${data.budget}`,
        `Preferred contact: ${data.contactMethod} (${data.preferredTime})`,
        `WhatsApp opt-in: ${data.whatsapp ? 'Yes' : 'No'}`,
        data.notes.trim() ? `Notes: ${data.notes.trim()}` : '',
      ].filter(Boolean);

      const validPackageId = getPackage(params.get('package') || '')?.id || '';
      const payload: EnquiryPayload = {
        type: 'itinerary',
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        destination: data.destinations.join(', '),
        packageId: validPackageId,
        departureCity: data.departureCity.trim(),
        travelDate: data.monthUndecided ? '' : data.month,
        adults: data.adults,
        children: data.children,
        budgetMin,
        budgetMax,
        travelStyle: data.styles.join(', '),
        message: summaryLines.join('\n'),
        contactPreference: data.contactMethod,
        consentGiven: true,
      };

      const saved = await submitItinerary(payload, {
        destinations: data.destinations,
        dateFlexibility: data.monthUndecided ? 'Still deciding' : data.dateFlexibility,
        travelDuration: data.travelDuration,
        preferences: [...data.styles, data.pace, data.stayStyle].filter(Boolean),
        specialOccasion: data.occasion,
        requirements: data.notes.trim(),
      });
      setResult(saved.referenceNumber);
      clearPlannerDraft();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'We could not save your request. Please try again.');
    } finally {
      setSending(false);
      submittingRef.current = false;
    }
  }

  const reviewRows: [string, string, number][] = [
    ['DESTINATIONS', data.destinations.join(', ') || '—', 0],
    ['WHEN', data.monthUndecided ? `Still deciding · ${data.travelDuration || 'Flexible length'}` : `${data.month || '—'} · ${data.dateFlexibility}${data.travelDuration ? ` · ${data.travelDuration}` : ''}`, 1],
    ['TRAVELERS', `${data.groupType} · ${data.adults} ${pluralize(data.adults, 'adult')}, ${data.children} ${pluralize(data.children, 'child', 'children')} · From ${data.departureCity.trim() || '—'}`, 2],
    ['OCCASION', data.occasion || 'General vacation', 2],
    ['PREFERENCES', [data.styles.join(', ') || 'Open to ideas', data.pace && `Pace: ${data.pace}`, data.stayStyle && `Stay: ${data.stayStyle}`].filter(Boolean).join(' · '), 3],
    ['BUDGET', `${data.budget || '—'} (indicative per person, flights excl.)`, 4],
    ['NOTES', data.notes.trim() || 'No additional notes', 5],
    ['CONTACT', `${data.fullName.trim()} · ${data.email.trim()} · ${data.phone.trim()} · Prefer ${data.contactMethod} (${data.preferredTime})${data.whatsapp ? ' · WhatsApp OK' : ''}`, 6],
  ];

  return (
    <div className="pl-page">
      <section className="pl-hero">
        <div className="pl-hero-inner">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Plan your trip' }]} />
          <Eyebrow>THE AURELIA CONCIERGE PLANNER</Eyebrow>
          <h1>Let’s design<br /><em>something extraordinary.</em></h1>
          <p>Eight calm steps to shape a thoughtful consultation brief—never a binding booking.</p>
          {initialDraft.packageTitle && (
            <div className="pl-context-chip">
              <Compass size={14} aria-hidden="true" />
              Starting from sample itinerary: <strong>{initialDraft.packageTitle}</strong>
            </div>
          )}
        </div>
      </section>

      {result ? (
        <section className="pl-success" role="status" aria-live="polite">
          <span className="success-icon" aria-hidden="true"><Check /></span>
          <Eyebrow>DEMONSTRATION REQUEST SAVED</Eyebrow>
          <h2>Your brief has been<br /><em>recorded.</em></h2>
          <p>Reference number: <strong>{result}</strong>. No payment was taken and no travel booking has been made. Your temporary draft has been cleared from this browser.</p>
          <div className="pl-success-summary">
            <span><strong>Places:</strong> {data.destinations.join(', ')}</span>
            <span><strong>When:</strong> {data.monthUndecided ? 'Flexible' : data.month}</span>
            <span><strong>Budget:</strong> {data.budget}</span>
          </div>
          <div className="pl-success-actions">
            <ButtonLink to="/packages" variant="dark">Explore curated journeys</ButtonLink>
            <button type="button" className="text-link" onClick={() => navigate('/')}>Return home <ArrowRight size={15} /></button>
          </div>
        </section>
      ) : (
        <div className="pl-shell">
          {/* Desktop Progress Rail */}
          <aside className="pl-rail" aria-label="Planner steps">
            <div className="pl-rail-head">
              <span className="eyebrow">PROGRESS</span>
              <strong>{Math.round(((step + 1) / STEPS.length) * 100)}%</strong>
            </div>
            <div className="pl-rail-bar" aria-hidden="true">
              <i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
            </div>
            <ol>
              {STEPS.map((name, i) => (
                <li key={name} className={i === step ? 'is-current' : i <= maxReachedStep ? 'is-reachable' : ''}>
                  <button
                    type="button"
                    onClick={() => i <= maxReachedStep && goToStep(i)}
                    disabled={i > maxReachedStep}
                    aria-current={i === step ? 'step' : undefined}
                  >
                    <span>{i < step ? <Check size={12} aria-hidden="true" /> : `0${i + 1}`}</span>
                    {name}
                  </button>
                </li>
              ))}
            </ol>
            <div className="pl-privacy-pill">
              <ShieldCheck size={15} aria-hidden="true" />
              <p>Travel preferences save locally for 14 days. Contact details (name, email, phone) are never stored in drafts.</p>
            </div>
            <button type="button" className="pl-clear-btn" onClick={handleStartOver}>
              <RotateCcw size={13} aria-hidden="true" /> Start over &amp; clear draft
            </button>
          </aside>

          {/* Main Step Card */}
          <section className="pl-card" ref={cardRef}>
            <div className="pl-card-top">
              <span>STEP 0{step + 1} OF 0{STEPS.length} · {STEPS[step].toUpperCase()}</span>
              <button type="button" className="pl-mob-reset" onClick={handleStartOver}>Clear draft</button>
            </div>

            {restoredNotice && (
              <div className="pl-draft-banner" role="status">
                <span><Sparkles size={14} aria-hidden="true" /> Restored your saved travel preferences. Enter contact info fresh on Step 7.</span>
                <button type="button" onClick={() => setRestoredNotice(false)}>Dismiss</button>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                className="pl-step-body"
                initial={reduce ? false : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: -8 }}
                transition={{ duration: reduce ? 0 : 0.18 }}
              >
                {step === 0 && (
                  <>
                    <Eyebrow>FIRST, THE PLACE</Eyebrow>
                    <h2>Where are you<br /><em>dreaming of?</em></h2>
                    <p className="pl-sub">Choose one or more places from our {destinations.length}-destination collection, or keep things open.</p>

                    <div className="pl-dest-tools">
                      <div className="pl-dest-search">
                        <Search size={16} aria-hidden="true" />
                        <label htmlFor="pl-dest-q" className="sr-only">Filter destinations</label>
                        <input
                          id="pl-dest-q"
                          placeholder="Search destination, country or region"
                          value={destSearch}
                          onChange={(e) => setDestSearch(e.target.value)}
                        />
                      </div>
                      <div className="pl-kind-pills" role="group" aria-label="Destination filter">
                        {(['All', 'International', 'India'] as const).map((k) => (
                          <button
                            key={k}
                            type="button"
                            className={destKind === k ? 'is-active' : ''}
                            aria-pressed={destKind === k}
                            onClick={() => setDestKind(k)}
                          >
                            {k}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`pl-undecided-card ${data.destinations.includes(UNDECIDED_DESTINATION) ? 'is-selected' : ''}`}
                      aria-pressed={data.destinations.includes(UNDECIDED_DESTINATION)}
                      onClick={() => toggleDestination(UNDECIDED_DESTINATION)}
                    >
                      <Compass size={18} aria-hidden="true" />
                      <span>
                        <strong>Open to suggestions</strong>
                        <small>Not sure yet—suggest places matching my season and mood</small>
                      </span>
                      {data.destinations.includes(UNDECIDED_DESTINATION) && <Check size={16} aria-hidden="true" />}
                    </button>

                    <div className="pl-dest-grid">
                      {visibleDestinations.map((d) => {
                        const selected = data.destinations.includes(d.name);
                        return (
                          <button
                            type="button"
                            key={d.id}
                            aria-pressed={selected}
                            className={`pl-dest-tile ${selected ? 'is-selected' : ''}`}
                            onClick={() => toggleDestination(d.name)}
                          >
                            <Image src={d.image} alt="" />
                            <span className="pl-dest-shade" aria-hidden="true" />
                            <span className="pl-dest-label">
                              <strong>{d.name}</strong>
                              <small>{d.domestic ? d.region : d.country}</small>
                            </span>
                            {selected && <i className="pl-dest-check" aria-hidden="true"><Check size={14} /></i>}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {step === 1 && (
                  <>
                    <Eyebrow>TIMING &amp; LENGTH</Eyebrow>
                    <h2>When shall we<br /><em>set off?</em></h2>
                    <p className="pl-sub">Pick an approximate current or future travel month, or mark dates as flexible. Selection does not confirm availability.</p>

                    <label className="pl-check-card">
                      <input
                        type="checkbox"
                        checked={data.monthUndecided}
                        onChange={(e) => change('monthUndecided', e.target.checked)}
                      />
                      <span>Still deciding on travel dates — keep my plan flexible</span>
                    </label>

                    <div className="pl-fields-grid">
                      <label className="form-field">
                        Preferred month
                        <input
                          type="month"
                          min={minMonth}
                          disabled={data.monthUndecided}
                          value={data.month}
                          onChange={(e) => change('month', e.target.value)}
                        />
                      </label>
                      <label className="form-field">
                        Date flexibility
                        <select value={data.dateFlexibility} onChange={(e) => change('dateFlexibility', e.target.value)}>
                          {PLANNER_DATE_FLEXIBILITY.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      </label>
                      <label className="form-field full">
                        Ideal trip length
                        <select value={data.travelDuration} onChange={(e) => change('travelDuration', e.target.value)}>
                          <option value="">Not sure yet</option>
                          {PLANNER_DURATIONS.filter(Boolean).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      </label>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <Eyebrow>WHO IS TRAVELLING</Eyebrow>
                    <h2>Good company<br /><em>makes a journey.</em></h2>
                    <p className="pl-sub">No passport numbers or children’s names are collected at this stage.</p>

                    <div className="pl-pill-row" role="group" aria-label="Traveller group type">
                      {PLANNER_GROUP_TYPES.map((g) => (
                        <button
                          key={g}
                          type="button"
                          className={`pl-pill ${data.groupType === g ? 'is-selected' : ''}`}
                          aria-pressed={data.groupType === g}
                          onClick={() => handleGroupPick(g)}
                        >
                          {g}
                        </button>
                      ))}
                    </div>

                    <div className="pl-fields-grid">
                      <label className="form-field">
                        Adults (1–20)
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={data.adults}
                          onChange={(e) => change('adults', Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
                        />
                      </label>
                      <label className="form-field">
                        Children (0–20)
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={data.children}
                          onChange={(e) => change('children', Math.min(20, Math.max(0, Number(e.target.value) || 0)))}
                        />
                      </label>
                      <label className="form-field">
                        Departure city
                        <input
                          maxLength={100}
                          placeholder="e.g. Mumbai, Bengaluru, Delhi"
                          value={data.departureCity}
                          onChange={(e) => change('departureCity', e.target.value)}
                        />
                      </label>
                      <label className="form-field">
                        Occasion (optional)
                        <select value={data.occasion} onChange={(e) => change('occasion', e.target.value)}>
                          <option value="">General vacation</option>
                          {PLANNER_OCCASIONS.filter(Boolean).map((occ) => <option key={occ} value={occ}>{occ}</option>)}
                        </select>
                      </label>
                    </div>
                  </>
                )}

                {step === 3 && (
                  <>
                    <Eyebrow>STYLE &amp; RHYTHM</Eyebrow>
                    <h2>How do you like<br /><em>to travel?</em></h2>
                    <p className="pl-sub">Select every mood that fits, plus optional pacing and stay style.</p>
                    <div className="pl-mood-grid">
                      {PLANNER_MOODS.map((m) => {
                        const active = data.styles.includes(m);
                        return (
                          <button
                            type="button"
                            key={m}
                            aria-pressed={active}
                            className={`pl-mood-btn ${active ? 'is-selected' : ''}`}
                            onClick={() => toggleMood(m)}
                          >
                            <span>{m}</span>
                            {active && <Check size={14} aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pl-optional-pair">
                      <div>
                        <span className="pl-label">Preferred pace (optional)</span>
                        <div className="pl-pill-row">
                          {PLANNER_PACES.map((p) => (
                            <button
                              key={p}
                              type="button"
                              className={`pl-pill ${data.pace === p ? 'is-selected' : ''}`}
                              aria-pressed={data.pace === p}
                              onClick={() => change('pace', data.pace === p ? '' : p)}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="pl-label">Stay style (optional)</span>
                        <div className="pl-pill-row">
                          {PLANNER_STAY_STYLES.map((s) => (
                            <button
                              key={s}
                              type="button"
                              className={`pl-pill ${data.stayStyle === s ? 'is-selected' : ''}`}
                              aria-pressed={data.stayStyle === s}
                              onClick={() => change('stayStyle', data.stayStyle === s ? '' : s)}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {step === 4 && (
                  <>
                    <Eyebrow>INDICATIVE BUDGET</Eyebrow>
                    <h2>What feels<br /><em>comfortable?</em></h2>
                    <p className="pl-sub">Indicative INR per-person guide (excluding international/domestic flights unless requested).</p>
                    <div className="pl-budget-grid">
                      {PLANNER_EXTENDED_BUDGETS.map((b, i) => {
                        const active = data.budget === b;
                        return (
                          <button
                            type="button"
                            key={b}
                            aria-pressed={active}
                            className={`pl-budget-card ${active ? 'is-selected' : ''}`}
                            onClick={() => change('budget', b)}
                          >
                            <span>0{i + 1}</span>
                            <strong>{b}</strong>
                            {active && <Check size={16} aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>

                    {matchingPackages.length > 0 && (
                      <div className="pl-match-preview">
                        <span className="eyebrow">RULE-BASED SAMPLE MATCHES</span>
                        <p>Sample itineraries overlapping your chosen places, styles or budget range:</p>
                        <div className="pl-match-list">
                          {matchingPackages.map((p) => (
                            <Link key={p.id} to={`/packages/${p.slug}`} target="_blank" rel="noreferrer">
                              <img src={p.heroImage} alt="" />
                              <span>
                                <strong>{p.title}</strong>
                                <small>{p.durationDays}D / {p.durationNights}N · From {formatINR(p.priceFromINR)}</small>
                              </span>
                              <ArrowRight size={14} aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {step === 5 && (
                  <>
                    <Eyebrow>ADDITIONAL NOTES</Eyebrow>
                    <h2>Anything else to<br /><em>keep in mind?</em></h2>
                    <p className="pl-sub">Optional. Share interests, room preferences or access needs—please avoid sensitive medical or identity details.</p>
                    <div className="pl-note-chips">
                      {NOTE_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            if (!data.notes.includes(chip)) {
                              change('notes', `${data.notes ? `${data.notes.trim()}\n` : ''}${chip}`.slice(0, 3000));
                            }
                          }}
                        >
                          + {chip}
                        </button>
                      ))}
                    </div>
                    <label className="form-field">
                      Your notes ({data.notes.length} / 3,000)
                      <textarea
                        rows={6}
                        maxLength={3000}
                        value={data.notes}
                        onChange={(e) => change('notes', e.target.value)}
                        placeholder="Quiet mornings, favourite foods, preferred neighbourhoods…"
                      />
                    </label>
                  </>
                )}

                {step === 6 && (
                  <>
                    <Eyebrow>CONTACT DETAILS</Eyebrow>
                    <h2>How should we<br /><em>reach you?</em></h2>
                    <p className="pl-sub">Entered fresh for this session—never saved in browser drafts or URLs.</p>
                    <div className="pl-fields-grid">
                      <label className="form-field">
                        Full name
                        <input
                          autoComplete="name"
                          maxLength={100}
                          value={data.fullName}
                          onChange={(e) => change('fullName', e.target.value)}
                          placeholder="Full name"
                        />
                      </label>
                      <label className="form-field">
                        Phone number
                        <input
                          type="tel"
                          autoComplete="tel"
                          maxLength={24}
                          value={data.phone}
                          onChange={(e) => change('phone', e.target.value)}
                          placeholder="+91 98765 43210"
                        />
                      </label>
                      <label className="form-field full">
                        Email address
                        <input
                          type="email"
                          autoComplete="email"
                          maxLength={254}
                          value={data.email}
                          onChange={(e) => change('email', e.target.value)}
                          placeholder="you@example.com"
                        />
                      </label>
                      <label className="form-field">
                        Preferred contact method
                        <select value={data.contactMethod} onChange={(e) => change('contactMethod', e.target.value as PlannerData['contactMethod'])}>
                          {PLANNER_CONTACT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </label>
                      <label className="form-field">
                        Preferred time (optional)
                        <select value={data.preferredTime} onChange={(e) => change('preferredTime', e.target.value)}>
                          {PLANNER_CONTACT_TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </label>
                    </div>
                    <label className="pl-consent-row">
                      <input type="checkbox" checked={data.whatsapp} onChange={(e) => change('whatsapp', e.target.checked)} />
                      <span>Optional: I am happy to receive follow-up messages on WhatsApp.</span>
                    </label>
                    <label className="pl-consent-row is-required">
                      <input type="checkbox" checked={data.consent} onChange={(e) => change('consent', e.target.checked)} />
                      <span>
                        Required: I agree to Aurelia Journeys using these details to handle this consultation request per the{' '}
                        <Link to="/privacy" className="inline-doc-link">privacy note</Link>. No marketing subscription is added.
                      </span>
                    </label>
                  </>
                )}

                {step === 7 && (
                  <>
                    <Eyebrow>FINAL REVIEW</Eyebrow>
                    <h2>A journey brief<br /><em>ready to send.</em></h2>
                    <p className="pl-sub">Edit any line below without losing the rest. Submitting creates a demonstration consultation request, not a confirmed booking.</p>
                    <div className="pl-review-list">
                      {reviewRows.map(([label, val, target]) => (
                        <div key={label}>
                          <small>{label}</small>
                          <strong>{val}</strong>
                          <button type="button" onClick={() => goToStep(target)}>Edit</button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>

            {error && <p className="api-error pl-error" role="alert">{error}</p>}

            <div className="pl-controls">
              {step > 0 ? (
                <button type="button" className="button button-outline" onClick={back}>
                  <ArrowLeft size={15} /> Previous
                </button>
              ) : (
                <span />
              )}
              {step < 7 ? (
                <button type="button" className="button button-dark" onClick={next}>
                  Continue <ArrowRight size={15} />
                </button>
              ) : (
                <button type="button" className="button button-gold" onClick={submit} disabled={sending}>
                  {sending ? 'Submitting request…' : 'Submit consultation request'} <ArrowRight size={15} />
                </button>
              )}
            </div>
          </section>

          {/* Desktop Live Trip Summary */}
          <aside className="pl-summary" aria-label="Live trip summary">
            <span className="eyebrow">YOUR BRIEF SO FAR</span>
            <h3>Trip snapshot</h3>
            <dl>
              <div>
                <dt>Destinations</dt>
                <dd>{data.destinations.length ? data.destinations.join(', ') : 'Not chosen yet'}</dd>
              </div>
              <div>
                <dt>When</dt>
                <dd>{data.monthUndecided ? 'Still deciding' : data.month || 'Not chosen yet'}</dd>
              </div>
              <div>
                <dt>Travellers</dt>
                <dd>{data.groupType} · {data.adults} {pluralize(data.adults, 'adult')}{data.children ? `, ${data.children} ${pluralize(data.children, 'child', 'children')}` : ''}</dd>
              </div>
              <div>
                <dt>Mood &amp; pace</dt>
                <dd>{[data.styles.slice(0, 3).join(', '), data.pace].filter(Boolean).join(' · ') || 'Open'}</dd>
              </div>
              <div>
                <dt>Indicative budget</dt>
                <dd>{data.budget || 'Not chosen yet'}</dd>
              </div>
            </dl>
            <p className="pl-summary-note">Prices and availability are finalized only after personal consultation.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
