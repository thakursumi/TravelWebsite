import { articles, destinations, packages, travelStyles } from '../data/travel';

export const DEMO_USER = {
  id: 1,
  email: 'demo-admin@example.com',
  fullName: 'Aria Kapoor (Demo)',
  role: 'super_admin' as const,
  status: 'active',
};

export const LEAD_STATUSES = [
  'new', 'contact_pending', 'contacted', 'requirements_received', 'qualified',
  'quotation_pending', 'quotation_sent', 'negotiation', 'follow_up',
  'converted', 'lost', 'closed', 'archived',
] as const;

export const LEAD_SOURCES = ['package_page', 'destination_page', 'planner', 'contact_page', 'quick_enquiry', 'homepage', 'manual'] as const;
export const LEAD_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;

export interface DemoStore {
  version: 1;
  nextId: number;
  destinations: Record<string, unknown>[];
  packages: Record<string, unknown>[];
  customers: Record<string, unknown>[];
  enquiries: Record<string, unknown>[];
  quotations: Record<string, unknown>[];
  bookings: Record<string, unknown>[];
  payments: Record<string, unknown>[];
  refunds: Record<string, unknown>[];
  tasks: Record<string, unknown>[];
  messages: Record<string, unknown>[];
  notifications: Record<string, unknown>[];
  activities: Record<string, unknown>[];
  journal: Record<string, unknown>[];
  media: Record<string, unknown>[];
  newsletter: Record<string, unknown>[];
  staff: Record<string, unknown>[];
  settings: { key: string; value: unknown; updatedAt: string }[];
  auditLogs: Record<string, unknown>[];
  automations: Record<string, unknown>[];
  assignmentRules: Record<string, unknown>[];
  jobs: Record<string, unknown>[];
  experiences: Record<string, unknown>[];
  accommodations: Record<string, unknown>[];
  homepage: {
    announcement: string; hero_eyebrow: string; hero_headline: string;
    hero_subcopy: string; featured_destination_id: string; show_seasonal_strip: number;
  };
  seo: Record<string, unknown>[];
}

const FIRST_NAMES = ['Aarav', 'Ananya', 'Rohan', 'Meera', 'Kabir', 'Diya', 'Vikram', 'Neha', 'Arjun', 'Priya', 'Siddharth', 'Kavya', 'Ishaan', 'Riya', 'Aditya', 'Tanvi', 'Nikhil', 'Sanya', 'Dev', 'Tara'];
const LAST_NAMES = ['Sharma', 'Nair', 'Kapoor', 'Desai', 'Mehta', 'Iyer', 'Verma', 'Reddy', 'Kulkarni', 'Malhotra'];

const daysAgo = (n: number, hour = 10) => {
  const d = new Date(Date.now() - n * 86_400_000);
  d.setUTCHours(hour, (n * 7) % 60, 0, 0);
  return d.toISOString();
};
const futureDay = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

export const DEMO_EMAIL_TEMPLATES = [
  { key: 'enquiry_acknowledgement', label: 'Enquiry Acknowledgement', purpose: 'transactional', activeTrigger: true, note: 'Simulated in standalone demo' },
  { key: 'consultant_assigned', label: 'Consultant Assigned', purpose: 'transactional', activeTrigger: true, note: 'Simulated in standalone demo' },
  { key: 'quotation_ready', label: 'Quotation Ready', purpose: 'transactional', activeTrigger: true, note: 'Simulated in standalone demo' },
  { key: 'followup_reminder', label: 'Gentle Follow-up', purpose: 'transactional', activeTrigger: true, note: 'Simulated in standalone demo' },
  { key: 'booking_received', label: 'Booking Request Received', purpose: 'transactional', activeTrigger: true, note: 'Simulated in standalone demo' },
  { key: 'payment_receipt', label: 'Payment Receipt (Demo)', purpose: 'transactional', activeTrigger: true, note: 'Simulated in standalone demo' },
  { key: 'supplier_confirmed', label: 'Supplier Confirmed', purpose: 'transactional', activeTrigger: true, note: 'Simulated in standalone demo' },
  { key: 'pre_departure_notes', label: 'Pre-Departure Notes', purpose: 'transactional', activeTrigger: false, note: 'Draft template' },
  { key: 'seasonal_journal', label: 'Seasonal Journal Note', purpose: 'marketing', activeTrigger: false, note: 'Explicit opt-in required' },
];

export function buildStandaloneDemoSeed(): DemoStore {
  const now = new Date().toISOString();
  const staff = [
    { id: 1, email: 'demo-admin@example.com', full_name: 'Aria Kapoor (Demo)', role: 'super_admin', status: 'active', is_available: 1, specializations: ['Bali', 'Maldives', 'Japan'], max_active_leads: 30, created_at: daysAgo(180) },
    { id: 2, email: 'vikram.ops@example.com', full_name: 'Vikram Rao (Demo)', role: 'admin', status: 'active', is_available: 1, specializations: ['Europe', 'Luxury'], max_active_leads: 30, created_at: daysAgo(160) },
    { id: 3, email: 'meera.desk@example.com', full_name: 'Meera Joshi (Demo)', role: 'travel_consultant', status: 'active', is_available: 1, specializations: ['Bali', 'Thailand', 'Maldives'], max_active_leads: 25, created_at: daysAgo(140) },
    { id: 4, email: 'kabir.desk@example.com', full_name: 'Kabir Sethi (Demo)', role: 'travel_consultant', status: 'active', is_available: 1, specializations: ['Japan', 'Switzerland', 'Italy'], max_active_leads: 25, created_at: daysAgo(120) },
    { id: 5, email: 'nina.cms@example.com', full_name: 'Nina Verma (Demo)', role: 'content_manager', status: 'active', is_available: 1, specializations: ['Editorial'], max_active_leads: 10, created_at: daysAgo(100) },
    { id: 6, email: 'dev.support@example.com', full_name: 'Dev Nair (Demo)', role: 'support_staff', status: 'active', is_available: 1, specializations: ['Support'], max_active_leads: 15, created_at: daysAgo(90) },
  ];
  const consultants = [staff[2], staff[3], staff[1], staff[0]];

  const extraDests = [
    { id: 'bhutan', slug: 'bhutan', name: 'Bhutan', country: 'Bhutan', region: 'Himalayas', domestic: false, image: '/images/destinations/ladakh.jpg', tagline: 'Cedar valleys, cliffside monasteries and quiet pace.', intro: 'Demo showcase destination pairing Himalayan monastic trails with intimate valley lodges.', bestTime: 'Mar–May, Sep–Nov', duration: '6–8 days', experiences: ['Tiger’s Nest morning ascent', 'Punakha farmhouse supper'], tip: 'Sustainable Development Fee applies per night.', styles: ['Culture', 'Wellness', 'Luxury'], coordinates: '27.47° N, 89.64° E' },
    { id: 'norway', slug: 'norway', name: 'Norwegian Fjords', country: 'Norway', region: 'Europe', domestic: false, image: '/images/destinations/swiss-alps.jpg', tagline: 'Glacial reflections, timber cabins and slow coastal trains.', intro: 'Demo showcase destination blending fjord crossings, alpine rail and Nordic coastal stays.', bestTime: 'May–Sep', duration: '7–10 days', experiences: ['Electric fjord cruise', 'Bergen rail panoramas'], tip: 'Pack waterproof layers even in summer.', styles: ['Adventure', 'Luxury', 'Slow Travel'], coordinates: '62.10° N, 7.21° E' },
  ];
  const allDests = [...destinations, ...extraDests];
  const demoDests = allDests.map((d) => ({ ...d, status: 'published', updatedAt: daysAgo(12) }));

  const demoPkgs: Record<string, unknown>[] = packages.map((p) => ({ ...p, status: 'published', updatedAt: daysAgo(10) }));
  const variants = ['Private Edition', 'Family Slow Pace', 'Honeymoon Reserve', 'Autumn Collection'];
  for (let i = 0; i < 22; i++) {
    const d = allDests[i % allDests.length];
    const variant = variants[i % variants.length];
    const days = 5 + (i % 6);
    const price = 78000 + (i % 10) * 19500 + (d.domestic ? -18000 : 28000);
    const id = `demo-${d.id}-${i + 1}`;
    demoPkgs.push({
      id, slug: id, title: `${d.name} — ${variant}`, destinationId: d.id, country: d.country, region: d.region,
      type: d.domestic ? 'Domestic' : 'International', durationDays: days, durationNights: days - 1,
      priceFromINR: price, currency: 'INR', category: d.styles[0] || 'Luxury', travelStyles: d.styles,
      heroImage: d.image, gallery: [d.image], highlights: d.experiences.slice(0, 3),
      inclusions: ['Private airport transfers', 'Boutique stay', 'Daily breakfast'], exclusions: ['Airfare', 'Personal expenses'],
      dayWiseItinerary: Array.from({ length: days }, (_, idx) => ({
        day: idx + 1,
        title: idx === 0 ? `Arrive in ${d.name}` : idx === days - 1 ? 'Leisure & departure' : d.experiences[idx % d.experiences.length],
        description: `Demo itinerary day ${idx + 1}: curated pacing with private chauffeur in ${d.name}.`,
      })),
      hotelCategory: '5-star Boutique (Demo)', transferIncluded: true, mealsIncluded: 'Daily breakfast',
      flightIncluded: false, visaInformation: 'Indicative demo visa guidance.', featured: i < 4,
      summary: `Demonstration package showcasing ${variant.toLowerCase()} travel across ${d.name}.`, status: 'published', updatedAt: daysAgo(8),
    });
  }

  const customers: Record<string, unknown>[] = Array.from({ length: 100 }, (_, i) => {
    const pref = i % 3 === 0 ? 'WhatsApp' : i % 3 === 1 ? 'Email' : 'Phone';
    return {
      id: i + 1,
      full_name: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[Math.floor(i / 10) % LAST_NAMES.length]}`,
      email: `guest${String(i + 1).padStart(3, '0')}@example.com`,
      phone: `+91 90000 ${String(10000 + i)}`,
      communication_preference: pref,
      notes: i % 4 === 0 ? 'Prefers boutique heritage stays (demo record).' : 'Fictional demo traveller profile.',
      enquiry_contact_opt_in: 1,
      whatsapp_opt_in: pref === 'WhatsApp' ? 1 : 0,
      whatsapp_opt_out_at: null,
      marketing_email_opt_in: i % 5 === 0 ? 1 : 0,
      marketing_whatsapp_opt_in: i % 8 === 0 ? 1 : 0,
      unsubscribed_email_at: null,
      email_suppressed_reason: '',
      status: 'active',
      created_at: daysAgo(120 - i),
      updated_at: daysAgo(120 - i),
    };
  });

  const enquiries: Record<string, unknown>[] = [];
  const activities: Record<string, unknown>[] = [];
  for (let i = 0; i < 60; i++) {
    const cust = customers[i];
    const pkg = demoPkgs[i % demoPkgs.length];
    const destName = allDests.find((x) => x.id === pkg.destinationId)?.name || String(pkg.country);
    const status = i < 25 ? 'converted' : i < 35 ? 'quotation_sent' : LEAD_STATUSES[i % LEAD_STATUSES.length];
    const assignee = consultants[i % consultants.length];
    const created = daysAgo(65 - i, 9 + (i % 8));
    const firstResp = status === 'new' ? null : daysAgo(65 - i, 11 + (i % 6));
    const ref = `AJ-DEMO-${String(1001 + i)}`;
    const source = LEAD_SOURCES[i % (LEAD_SOURCES.length - 1)];
    enquiries.push({
      reference_number: ref,
      type: i % 4 === 0 ? 'itinerary' : i % 4 === 1 ? 'package' : i % 4 === 2 ? 'contact' : 'callback',
      full_name: cust.full_name, email: cust.email, phone: cust.phone, destination: destName,
      package_id: pkg.id, departure_city: ['Mumbai', 'Delhi', 'Bengaluru', 'Pune'][i % 4],
      travel_date: futureDay(45 + i * 2).slice(0, 7), adults: 2 + (i % 3), children: i % 5 === 0 ? 1 : 0,
      budget_min: Math.round(Number(pkg.priceFromINR) * 0.8), budget_max: Math.round(Number(pkg.priceFromINR) * 1.4),
      travel_style: travelStyles[i % travelStyles.length].title,
      message: `Sample demo enquiry for ${String(pkg.title)} (standalone browser sandbox).`,
      internal_notes: '', contact_preference: cust.communication_preference, consent_given: 1,
      status, priority: LEAD_PRIORITIES[i % LEAD_PRIORITIES.length], source,
      customer_id: cust.id, assigned_to_user_id: assignee.id, assigned_to_name: assignee.full_name,
      whatsapp_opt_in: cust.whatsapp_opt_in, first_response_at: firstResp, last_activity_at: firstResp || created,
      created_at: created, updated_at: firstResp || created,
    });
    activities.push({ id: i * 2 + 1, enquiry_ref: ref, customer_id: cust.id, event_type: 'enquiry_submitted', actor_type: 'customer', actor_email: cust.email, summary: `Demo enquiry received via ${source}.`, created_at: created });
    if (firstResp) activities.push({ id: i * 2 + 2, enquiry_ref: ref, customer_id: cust.id, event_type: 'lead_assigned', actor_type: 'system', actor_email: 'system', summary: `Assigned to ${assignee.full_name}.`, created_at: firstResp });
  }

  const quotations: Record<string, unknown>[] = [];
  const bookings: Record<string, unknown>[] = [];
  const payments: Record<string, unknown>[] = [];
  let paySeq = 1;
  for (let i = 0; i < 35; i++) {
    const enq = enquiries[i];
    const pkg = demoPkgs[i % demoPkgs.length];
    const adults = Number(enq.adults);
    const children = Number(enq.children);
    const unitMinor = Number(pkg.priceFromINR) * 100;
    const subtotalMinor = (adults + children) * unitMinor + 1500000;
    const discountMinor = i % 3 === 0 ? 500000 : 0;
    const totalMinor = subtotalMinor - discountMinor;
    const depositMinor = Math.round(totalMinor * 0.4);
    const isAccepted = i < 25;
    const qRef = `QT-DEMO-${String(2001 + i)}`;
    const qStatus = isAccepted ? 'accepted' : i < 30 ? 'sent' : i < 33 ? 'viewed' : 'draft';
    const created = daysAgo(35 - i);
    const qId = i + 1;
    quotations.push({
      id: qId, reference_number: qRef, version: 1, enquiry_ref: enq.reference_number,
      customer_id: enq.customer_id, customer_name: enq.full_name, consultant_name: enq.assigned_to_name,
      package_id: pkg.id, title: pkg.title, destinations_json: JSON.stringify([enq.destination]),
      travel_start_date: futureDay(50 + i * 3), travel_end_date: futureDay(50 + i * 3 + Number(pkg.durationDays)),
      adults, children, currency: 'INR', subtotal_minor: subtotalMinor, discount_minor: discountMinor,
      tax_label: '', tax_rate_bps: 0, tax_minor: 0, total_minor: totalMinor,
      deposit_minor: depositMinor, balance_minor: totalMinor - depositMinor,
      valid_until: futureDay(15 + i), status: qStatus,
      line_items_json: JSON.stringify([
        { description: `${String(pkg.title)} stay & curation`, basis: 'per_person', quantity: 1, unitAmountMinor: unitMinor, lineTotalMinor: (adults + children) * unitMinor, included: true },
        { description: 'Private airport & intercity transfers', basis: 'fixed_group', quantity: 1, unitAmountMinor: 1500000, lineTotalMinor: 1500000, included: true },
      ]),
      terms: 'Demo quotation — indicative INR only, no real reservation.',
      created_at: created, updated_at: created,
    });
    if (isAccepted) {
      const bId = i + 1;
      const bRef = `BK-DEMO-${String(3001 + i)}`;
      const receivedMinor = i < 8 ? totalMinor : i < 18 ? depositMinor : 0;
      const refundedMinor = i === 0 ? Math.round(depositMinor * 0.25) : 0;
      const outstandingMinor = totalMinor - receivedMinor;
      const payStatus = refundedMinor > 0 ? 'partially_refunded' : outstandingMinor === 0 ? 'paid' : receivedMinor > 0 ? 'partially_paid' : 'unpaid';
      const bookStatus = i < 5 ? 'confirmed' : i < 18 ? 'supplier_confirmation_pending' : 'awaiting_payment';
      bookings.push({
        id: bId, reference_number: bRef, customer_id: enq.customer_id, customer_name: enq.full_name,
        enquiry_ref: enq.reference_number, quotation_id: qId, quotation_ref: qRef, destination: enq.destination,
        travel_start_date: futureDay(50 + i * 3), travel_end_date: futureDay(50 + i * 3 + Number(pkg.durationDays)),
        adults, children, currency: 'INR', total_minor: totalMinor, amount_received_minor: receivedMinor,
        refunded_minor: refundedMinor, outstanding_minor: outstandingMinor, payment_status: payStatus,
        booking_status: bookStatus, supplier_confirmed: i < 5 ? 1 : 0, consultant_name: enq.assigned_to_name,
        created_at: created, updated_at: created,
      });
      if (receivedMinor > 0) {
        payments.push({
          id: paySeq++, reference_number: `PAY-DEMO-${String(4001 + i)}`, booking_id: bId, booking_ref: bRef,
          customer_name: enq.full_name, provider: 'demo_simulated', provider_payment_id: `pay_sim_${4001 + i}`,
          currency: 'INR', received_minor: receivedMinor, refunded_minor: refundedMinor,
          status: refundedMinor > 0 ? 'partially_refunded' : 'captured', is_verified: 0,
          receipt_number: `RCPT-DEMO-${4001 + i}`, created_at: created,
        });
      }
    }
  }

  const tasks = Array.from({ length: 25 }, (_, i) => {
    const enq = enquiries[i];
    const overdue = i < 4;
    return {
      id: i + 1, enquiry_ref: enq.reference_number, customer_id: enq.customer_id,
      assigned_to_user_id: enq.assigned_to_user_id, assigned_to_name: enq.assigned_to_name,
      task_type: i % 3 === 0 ? 'follow_up_quotation' : i % 3 === 1 ? 'prepare_itinerary' : 'contact_customer',
      title: `Follow up: ${String(enq.full_name)} (${String(enq.destination)})`,
      notes: 'Simulated demo follow-up task.', priority: overdue ? 'high' : 'normal',
      due_at: overdue ? daysAgo(2 + i) : new Date(Date.now() + (i + 1) * 86_400_000).toISOString(),
      status: i > 20 ? 'completed' : 'pending', created_at: daysAgo(15),
    };
  });

  const messages = Array.from({ length: 20 }, (_, i) => {
    const enq = enquiries[i];
    const ch = i % 2 === 0 ? 'email' : 'whatsapp';
    const inbound = i % 4 === 3;
    return {
      id: i + 1, enquiry_ref: enq.reference_number, customer_id: enq.customer_id,
      channel: ch, direction: inbound ? 'inbound' : 'outbound',
      recipient: ch === 'email' ? enq.email : enq.phone,
      subject: ch === 'email' ? `Your ${String(enq.destination)} journey brief` : '',
      body_preview: inbound ? 'Could we upgrade the room category? (Demo inbound reply)' : `Simulated ${ch} dispatch for ${String(enq.reference_number)} (no real message sent).`,
      provider: 'demo_simulated', status: inbound ? 'delivered' : i % 5 === 0 ? 'read' : 'delivered',
      is_unread: inbound && i < 12 ? 1 : 0, created_at: daysAgo(20 - i),
    };
  });

  const mediaMap = new Map<string, Record<string, unknown>>();
  let mediaId = 1;
  for (const d of allDests) {
    if (!mediaMap.has(d.image)) {
      mediaMap.set(d.image, { id: mediaId++, storage_key: d.image, filename: d.image.split('/').pop(), mime_type: 'image/jpeg', byte_size: 185000, alt_text: `${d.name} editorial photograph`, is_conceptual: 1, status: 'active', created_at: daysAgo(25) });
    }
  }
  for (const s of travelStyles) {
    if (!mediaMap.has(s.image)) {
      mediaMap.set(s.image, { id: mediaId++, storage_key: s.image, filename: s.image.split('/').pop(), mime_type: 'image/jpeg', byte_size: 162000, alt_text: `${s.title} experience image`, is_conceptual: 1, status: 'active', created_at: daysAgo(22) });
    }
  }
  mediaMap.set('/images/social/aurelia-og-default.jpg', { id: mediaId++, storage_key: '/images/social/aurelia-og-default.jpg', filename: 'aurelia-og-default.jpg', mime_type: 'image/jpeg', byte_size: 166303, alt_text: 'Aurelia Journeys OG cover', is_conceptual: 1, status: 'active', created_at: daysAgo(20) });

  const extraArticles = [
    { slug: 'demo-bhutan-monasteries', title: 'Slow Mornings in Bhutan’s Paro Valley', category: 'Culture', image: '/images/destinations/ladakh.jpg', reading_time: 5, excerpt: 'Unhurried monastery hikes and cedar-smoke evenings.', status: 'published' },
    { slug: 'demo-norway-fjords-rail', title: 'Norway by Electric Ferry & Alpine Rail', category: 'Slow Travel', image: '/images/destinations/swiss-alps.jpg', reading_time: 6, excerpt: 'Weaving Bergen, Flåm and quiet fjord villages into one week.', status: 'published' },
    { slug: 'demo-maldives-atolls', title: 'Choosing the Right Atoll in the Maldives', category: 'Honeymoon', image: '/images/hero/maldives-overwater.jpg', reading_time: 4, excerpt: 'Lagoon vs house-reef considerations for overwater stays.', status: 'published' },
    { slug: 'demo-rajasthan-courtyards', title: 'Architecture of Quiet Courtyards in Rajasthan', category: 'Heritage', image: '/images/destinations/rajasthan.jpg', reading_time: 7, excerpt: 'Stepwells, havelis and dusk dining without rushed sightseeing.', status: 'published' },
  ];

  return {
    version: 1,
    nextId: 500,
    destinations: demoDests,
    packages: demoPkgs,
    customers,
    enquiries,
    quotations,
    bookings,
    payments,
    refunds: [],
    tasks,
    messages,
    notifications: Array.from({ length: 12 }, (_, i) => ({
      id: i + 1, event_type: i % 2 === 0 ? 'enquiry_received' : 'quotation_accepted',
      title: `Demo alert: ${String(enquiries[i].reference_number)}`,
      body: `${String(enquiries[i].full_name)} · ${String(enquiries[i].destination)}`,
      entity_type: 'enquiry', entity_id: enquiries[i].reference_number, is_read: i > 5 ? 1 : 0, created_at: daysAgo(12 - i),
    })),
    activities,
    journal: [
      ...articles.map((a) => ({ slug: a.slug, title: a.title, category: a.category, image: a.image, reading_time: a.readingTime, excerpt: a.excerpt, status: 'published' })),
      ...extraArticles,
    ],
    media: [...mediaMap.values()],
    newsletter: Array.from({ length: 15 }, (_, i) => ({ id: i + 1, email: `reader${i + 1}@example.com`, status: 'subscribed', consent_given: 1, consent_at: daysAgo(30 - i), updated_at: daysAgo(30 - i) })),
    staff,
    settings: [
      { key: 'brand_name', value: 'Aurelia Journeys (Standalone Demo)', updatedAt: now },
      { key: 'sample_mode', value: true, updatedAt: now },
      { key: 'default_currency', value: 'INR', updatedAt: now },
      { key: 'contact_info', value: { email: 'concierge@example.com', phone: '+91 00000 00000 (Demo)' }, updatedAt: now },
      { key: 'verified_social_links', value: { instagram: 'https://example.com/aurelia-demo' }, updatedAt: now },
    ],
    auditLogs: Array.from({ length: 16 }, (_, i) => ({
      id: i + 1, actor_email: 'demo-admin@example.com',
      action: ['quotation.published', 'destination.updated', 'lead.updated', 'package.updated'][i % 4],
      entity_type: 'demo_record', entity_id: `DEMO-${i + 1}`, metadata_json: '{}', request_id: `req-local-${i + 1}`, created_at: daysAgo(16 - i),
    })),
    automations: [
      { key: 'new_enquiry_intake', name: 'Workflow A: New enquiry acknowledgement', trigger_event: 'enquiry.created', enabled: 1, delay_minutes: 0, max_retries: 3, last_run_at: daysAgo(1) },
      { key: 'followup_due_reminder', name: 'Workflow B: Follow-up due & overdue alerts', trigger_event: 'task.due', enabled: 1, delay_minutes: 0, max_retries: 2, last_run_at: daysAgo(0) },
      { key: 'unassigned_lead_alert', name: 'Workflow C: Unassigned lead escalation', trigger_event: 'lead.unassigned', enabled: 1, delay_minutes: 0, max_retries: 2, last_run_at: null },
      { key: 'communication_failure_retry', name: 'Workflow D: Communication failure retry', trigger_event: 'message.failed', enabled: 1, delay_minutes: 5, max_retries: 3, last_run_at: null },
      { key: 'quotation_followup_task', name: 'Workflow E: Quotation sent follow-up task', trigger_event: 'quotation.sent', enabled: 1, delay_minutes: 1440, max_retries: 2, last_run_at: daysAgo(2) },
      { key: 'customer_reply_notify', name: 'Workflow F: Inbound reply alert', trigger_event: 'message.inbound', enabled: 1, delay_minutes: 0, max_retries: 2, last_run_at: daysAgo(1) },
    ],
    assignmentRules: [{ id: 1, name: 'Default Lead Routing', mode: 'round_robin', enabled: 1 }],
    jobs: [
      { id: 1, workflow_key: 'new_enquiry_intake', job_type: 'send_enquiry_acknowledgement', status: 'completed', attempts: 1, max_attempts: 3, last_error: '', next_run_at: daysAgo(1) },
      { id: 2, workflow_key: 'followup_due_reminder', job_type: 'scan_overdue_tasks', status: 'pending', attempts: 0, max_attempts: 2, last_error: '', next_run_at: futureDay(1) },
    ],
    experiences: travelStyles.map((s, i) => ({
      id: `exp-${s.id}`, title: `${s.title} Immersion`, category: s.title, destination_id: allDests[i % allDests.length].id,
      duration: `${2 + (i % 4)} hours`, price_from_inr: 12500 + i * 4500, summary: s.description, image: s.image, status: 'published',
    })),
    accommodations: allDests.slice(0, 12).map((d, i) => ({
      id: `acc-${d.id}`, name: `The ${d.name} Sanctuary (Demo)`, destination_id: d.id,
      tier: ['Luxury Reserve', 'Heritage Boutique', 'Private Pool Villa', 'Alpine Chalet'][i % 4],
      room_style: 'Suite with private terrace', nightly_inr: 28000 + i * 6500, amenities: 'Breakfast, Spa access, Airport transfer', status: 'published',
    })),
    homepage: {
      announcement: 'Standalone Browser Demo — Changes persist locally in your browser without touching the live site.',
      hero_eyebrow: 'BESPOKE PRIVATE TRAVEL · STANDALONE DEMO',
      hero_headline: 'Beyond destinations. Into extraordinary.',
      hero_subcopy: 'This preview reads strictly from your browser’s isolated demonstration store—no backend required.',
      featured_destination_id: 'santorini',
      show_seasonal_strip: 1,
    },
    seo: [
      { route: '/', meta_title: 'Beyond destinations. Into extraordinary. | Aurelia Journeys', meta_description: 'Luxury tailor-made journeys across 20 demo destinations.', robots_directive: 'index, follow', canonical_note: 'Canonical root' },
      { route: '/destinations', meta_title: 'Explore destinations | Aurelia Journeys', meta_description: 'Domestic and international luxury regions.', robots_directive: 'index, follow', canonical_note: 'Query stripped' },
      { route: '/packages', meta_title: 'Curated journeys | Aurelia Journeys', meta_description: 'Compare indicative INR travel packages.', robots_directive: 'index, follow', canonical_note: 'Query stripped' },
      { route: '/demo-login', meta_title: 'Explore Super Admin Demo | Aurelia Journeys', meta_description: 'Standalone interactive demo login.', robots_directive: 'noindex, nofollow', canonical_note: 'Excluded from sitemap' },
      { route: '/demo-preview', meta_title: 'Demo Website Preview | Aurelia Journeys', meta_description: 'Local demo CMS preview.', robots_directive: 'noindex, nofollow', canonical_note: 'Excluded from sitemap' },
    ],
  };
}
