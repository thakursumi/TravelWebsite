import { randomBytes } from 'node:crypto';
import Database from 'better-sqlite3';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { articles, destinations, packages, travelStyles } from '../../../src/data/travel';
import { hashPassword } from '../auth/crypto';
import { initFullSchema } from '../database/db';
import { LEAD_PRIORITIES, LEAD_SOURCES, LEAD_STATUSES } from '../database/crmSchema';
import { computeQuotationTotals } from '../services/pricing';

export function initDemoExtrasSchema(target: Database.Database) {
  target.exec(`
    CREATE TABLE IF NOT EXISTS demo_experiences (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      destination_id TEXT NOT NULL,
      duration TEXT NOT NULL,
      price_from_inr INTEGER NOT NULL DEFAULT 0,
      summary TEXT NOT NULL,
      image TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS demo_accommodations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      destination_id TEXT NOT NULL,
      tier TEXT NOT NULL,
      room_style TEXT NOT NULL,
      nightly_inr INTEGER NOT NULL DEFAULT 0,
      amenities TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS demo_homepage_cms (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      announcement TEXT NOT NULL,
      hero_eyebrow TEXT NOT NULL,
      hero_headline TEXT NOT NULL,
      hero_subcopy TEXT NOT NULL,
      featured_destination_id TEXT NOT NULL,
      show_seasonal_strip INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS demo_seo_meta (
      route TEXT PRIMARY KEY,
      meta_title TEXT NOT NULL,
      meta_description TEXT NOT NULL,
      robots_directive TEXT NOT NULL DEFAULT 'index, follow',
      canonical_note TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

const FIRST_NAMES = [
  'Aarav', 'Ananya', 'Rohan', 'Meera', 'Kabir', 'Diya', 'Vikram', 'Neha', 'Arjun', 'Priya',
  'Siddharth', 'Kavya', 'Ishaan', 'Riya', 'Aditya', 'Tanvi', 'Nikhil', 'Sanya', 'Dev', 'Tara',
];
const LAST_NAMES = [
  'Sharma', 'Nair', 'Kapoor', 'Desai', 'Mehta', 'Iyer', 'Verma', 'Reddy', 'Kulkarni', 'Malhotra',
];

function daysAgoIso(daysAgo: number, hour = 10): string {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  d.setUTCHours(hour, (daysAgo * 7) % 60, 0, 0);
  return d.toISOString();
}

function futureDateStr(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Builds the deterministic, mathematically consistent synthetic demo template SQLite DB once.
 * Zero real customer records, zero production secrets, all emails strictly RFC 2606 `@example.com`.
 */
export function buildDemoTemplateDb(templatePath: string) {
  mkdirSync(dirname(templatePath), { recursive: true });
  for (const s of ['', '-wal', '-shm']) {
    if (existsSync(`${templatePath}${s}`)) rmSync(`${templatePath}${s}`);
  }
  const tdb = new Database(templatePath);
  initFullSchema(tdb);
  initDemoExtrasSchema(tdb);

  const randomLockedHash = () => hashPassword(randomBytes(24).toString('base64url'));

  const seedTx = tdb.transaction(() => {
    // 1. 6 Demo Staff Accounts (random locked hashes — impossible to reuse in prod)
    const staffDefs: Array<[string, string, string, string[]]> = [
      ['demo-admin@example.com', 'Aria Kapoor (Demo)', 'super_admin', ['Bali', 'Maldives', 'Japan', 'Switzerland']],
      ['vikram.ops@example.com', 'Vikram Rao (Demo)', 'admin', ['Europe', 'Luxury', 'Honeymoon']],
      ['meera.desk@example.com', 'Meera Joshi (Demo)', 'travel_consultant', ['Bali', 'Thailand', 'Vietnam', 'Maldives']],
      ['kabir.desk@example.com', 'Kabir Sethi (Demo)', 'travel_consultant', ['Japan', 'Switzerland', 'Italy', 'France']],
      ['nina.cms@example.com', 'Nina Verma (Demo)', 'content_manager', ['Editorial', 'Journal']],
      ['dev.support@example.com', 'Dev Nair (Demo)', 'support_staff', ['Guest Support']],
    ];
    const insertStaff = tdb.prepare(
      'INSERT INTO staff_users (email, full_name, password_hash, role, status, specializations_json, is_available, max_active_leads) VALUES (?, ?, ?, ?, ?, ?, 1, 30)',
    );
    const staffIds = staffDefs.map(([email, name, role, specs]) =>
      Number(insertStaff.run(email, name, randomLockedHash(), role, 'active', JSON.stringify(specs)).lastInsertRowid),
    );
    const consultantIds = [staffIds[2], staffIds[3], staffIds[1], staffIds[0]];

    // 2. 20 Destinations (18 catalog + 2 demo showcase destinations)
    const insertDest = tdb.prepare(
      `INSERT INTO destinations (id, slug, name, country, region, domestic, image, tagline, intro, best_time, duration, experiences_json, tip, styles_json, coordinates, practical_json, status, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
    );
    const extraDests = [
      {
        id: 'bhutan',
        slug: 'bhutan',
        name: 'Bhutan',
        country: 'Bhutan',
        region: 'Himalayas',
        domestic: false,
        image: '/images/destinations/ladakh.jpg',
        tagline: 'Cedar valleys, cliffside monasteries and quiet pace.',
        intro: 'Demo showcase destination: serene Himalayan kingdom pairing monastic trails with intimate valley lodges.',
        bestTime: 'Mar–May, Sep–Nov',
        duration: '6–8 days',
        experiences: ['Tiger’s Nest morning ascent', 'Punakha farmhouse supper', 'Private archery session'],
        tip: 'Sustainable Development Fee applies per night for international guests.',
        styles: ['Culture', 'Wellness', 'Luxury'],
        coordinates: '27.47° N, 89.64° E',
      },
      {
        id: 'norway',
        slug: 'norway',
        name: 'Norwegian Fjords',
        country: 'Norway',
        region: 'Europe',
        domestic: false,
        image: '/images/destinations/swiss-alps.jpg',
        tagline: 'Glacial reflections, timber cabins and slow coastal trains.',
        intro: 'Demo showcase destination: dramatic fjord crossings, alpine rail segments and Nordic coastal dining.',
        bestTime: 'May–Sep',
        duration: '7–10 days',
        experiences: ['Electric fjord cruise', 'Bergen rail panoramas', 'Coastal sauna & cold plunge'],
        tip: 'Pack waterproof outer layers even in midsummer.',
        styles: ['Adventure', 'Luxury', 'Slow Travel'],
        coordinates: '62.10° N, 7.21° E',
      },
    ];
    const allDests = [...destinations, ...extraDests];
    allDests.forEach((d, i) => {
      insertDest.run(
        d.id, d.slug, d.name, d.country, d.region, d.domestic ? 1 : 0, d.image, d.tagline, d.intro,
        d.bestTime, d.duration, JSON.stringify(d.experiences), d.tip, JSON.stringify(d.styles),
        d.coordinates, null, i + 1,
      );
    });

    // 3. 40 Travel Packages (18 base + 22 demo signature/seasonal variations across all 20 destinations)
    const insertPkg = tdb.prepare(
      `INSERT INTO travel_packages (id, slug, title, destination_id, country, region, type, duration_days, duration_nights, price_from_inr, currency, category, travel_styles_json, hero_image, gallery_json, highlights_json, inclusions_json, exclusions_json, itinerary_json, route_json, hotel_category, transfer_included, meals_included, flight_included, visa_information, faq_json, featured, sample_pricing, summary, status, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, 0, ?, '[]', ?, 1, ?, 'published', ?)`,
    );
    const allPkgRefs: Array<{ id: string; title: string; destId: string; destName: string; price: number; days: number }> = [];
    packages.forEach((p, i) => {
      insertPkg.run(
        p.id, p.slug, p.title, p.destinationId, p.country, p.region, p.type,
        p.durationDays, p.durationNights, p.priceFromINR, p.category, JSON.stringify(p.travelStyles),
        p.heroImage, JSON.stringify(p.gallery), JSON.stringify(p.highlights),
        JSON.stringify(p.inclusions), JSON.stringify(p.exclusions), JSON.stringify(p.dayWiseItinerary),
        p.hotelCategory, p.transferIncluded ? 1 : 0, p.mealsIncluded, p.visaInformation,
        p.featured ? 1 : 0, p.summary, i + 1,
      );
      const destObj = allDests.find((x) => x.id === p.destinationId);
      allPkgRefs.push({ id: p.id, title: p.title, destId: p.destinationId, destName: destObj?.name || p.country, price: p.priceFromINR, days: p.durationDays });
    });

    const variants = [
      'Private Edition',
      'Family Slow Pace',
      'Honeymoon Reserve',
      'Autumn Collection',
    ];
    for (let i = 0; i < 22; i++) {
      const dest = allDests[i % allDests.length];
      const variant = variants[i % variants.length];
      const days = 5 + (i % 6);
      const nights = days - 1;
      const price = 78000 + (i % 10) * 19500 + (dest.domestic ? -18000 : 28000);
      const id = `demo-${dest.id}-${i + 1}`;
      const title = `${dest.name} — ${variant}`;
      const itinerary = Array.from({ length: days }, (_, dIdx) => ({
        day: dIdx + 1,
        title: dIdx === 0 ? `Arrive in ${dest.name}` : dIdx === days - 1 ? `Leisure morning & departure` : `${dest.experiences[dIdx % dest.experiences.length]}`,
        description: `Demo itinerary day ${dIdx + 1}: curated pacing with private chauffeur support and boutique stay in ${dest.name}.`,
      }));
      insertPkg.run(
        id, id, title, dest.id, dest.country, dest.region, dest.domestic ? 'Domestic' : 'International',
        days, nights, price, dest.styles[0] || 'Luxury', JSON.stringify(dest.styles),
        dest.image, JSON.stringify([dest.image]), JSON.stringify(dest.experiences.slice(0, 3)),
        JSON.stringify(['Private airport transfers', 'Boutique heritage or resort stay', 'Daily breakfast', 'Dedicated demo concierge']),
        JSON.stringify(['International flights', 'Visa charges', 'Personal expenses']),
        JSON.stringify(itinerary), '5-star Boutique (Demo)', 1, 'Daily breakfast',
        'Indicative visa guidance provided during consultation.', i < 4 ? 1 : 0,
        `Demonstration package showcasing ${variant.toLowerCase()} travel across ${dest.name}.`,
        packages.length + i + 1,
      );
      allPkgRefs.push({ id, title, destId: dest.id, destName: dest.name, price, days });
    }

    // 4. Categories (8)
    const insertCat = tdb.prepare('INSERT INTO travel_categories (id, title, description, image, sort_order, status) VALUES (?, ?, ?, ?, ?, ?)');
    travelStyles.forEach((s, i) => insertCat.run(s.id, s.title, s.description, s.image, i + 1, 'published'));

    // 5. 10 Journal Articles (6 base + 4 demo editorial stories)
    const insertArticle = tdb.prepare(
      'INSERT INTO journal_articles (slug, title, category, image, reading_time, excerpt, body_json, tips_json, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    articles.forEach((a) => {
      insertArticle.run(a.slug, a.title, a.category, a.image, a.readingTime, a.excerpt, JSON.stringify(a.body), JSON.stringify(a.tips), 'published');
    });
    const extraArticles = [
      ['demo-bhutan-monasteries', 'Slow Mornings in Bhutan’s Paro Valley', 'Culture', '/images/destinations/ladakh.jpg', 5, 'Notes on unhurried monastery hikes and cedar-smoke evenings.'],
      ['demo-norway-fjords-rail', 'Norway by Electric Ferry & Alpine Rail', 'Slow Travel', '/images/destinations/swiss-alps.jpg', 6, 'How to weave Bergen, Flåm and quiet fjord villages into one week.'],
      ['demo-maldives-atolls', 'Choosing the Right Atoll in the Maldives', 'Honeymoon', '/images/hero/maldives-overwater.jpg', 4, 'Lagoon vs house-reef considerations for calm overwater stays.'],
      ['demo-rajasthan-courtyards', 'Architecture of Quiet Courtyards in Rajasthan', 'Heritage', '/images/destinations/rajasthan.jpg', 7, 'Stepwells, havelis and dusk dining without rushed sightseeing.'],
    ] as const;
    for (const [slug, title, cat, img, mins, excerpt] of extraArticles) {
      insertArticle.run(slug, title, cat, img, mins, excerpt, JSON.stringify([{ heading: 'Field Note (Demo)', paragraphs: [excerpt, 'Demonstration editorial entry created for CMS preview.'] }]), JSON.stringify(['Travel unhurriedly', 'Book early in peak shoulder season']), 'published');
    }

    // 6. Media Assets (44 representative assets)
    const insertMedia = tdb.prepare(
      'INSERT OR IGNORE INTO media_assets (storage_key, filename, mime_type, byte_size, alt_text, is_conceptual, uploaded_by) VALUES (?, ?, ?, ?, ?, 1, ?)',
    );
    allDests.forEach((d) => {
      const fn = d.image.split('/').pop() || `${d.slug}.jpg`;
      insertMedia.run(d.image, fn, 'image/jpeg', 185000, `${d.name} editorial photograph`, staffIds[4]);
    });
    travelStyles.forEach((s) => {
      const fn = s.image.split('/').pop() || `${s.id}.jpg`;
      insertMedia.run(s.image, fn, 'image/jpeg', 162000, `${s.title} experience image`, staffIds[4]);
    });
    insertMedia.run('/images/social/aurelia-og-default.jpg', 'aurelia-og-default.jpg', 'image/jpeg', 166303, 'Aurelia Journeys social preview cover', staffIds[4]);

    // 7. 100 Fictional Customers (strictly RFC 2606 example.com)
    const insertCust = tdb.prepare(
      `INSERT INTO customers (full_name, email, phone, communication_preference, notes, enquiry_contact_opt_in, whatsapp_opt_in, marketing_email_opt_in, marketing_whatsapp_opt_in, status, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, 'active', ?)`,
    );
    const custRows: Array<{ id: number; name: string; email: string; phone: string; pref: 'Email' | 'Phone' | 'WhatsApp' }> = [];
    for (let i = 0; i < 100; i++) {
      const name = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[Math.floor(i / 10) % LAST_NAMES.length]}`;
      const email = `guest${String(i + 1).padStart(3, '0')}@example.com`;
      const phone = `+91 90000 ${String(10000 + i)}`;
      const pref = i % 3 === 0 ? 'WhatsApp' : i % 3 === 1 ? 'Email' : 'Phone';
      const id = Number(
        insertCust.run(
          name, email, phone, pref,
          i % 4 === 0 ? 'Prefers boutique heritage stays and late breakfasts (demo record).' : 'Fictional demo traveller profile.',
          pref === 'WhatsApp' ? 1 : 0, i % 5 === 0 ? 1 : 0, i % 8 === 0 ? 1 : 0, daysAgoIso(120 - i),
        ).lastInsertRowid,
      );
      custRows.push({ id, name, email, phone, pref });
    }

    // 8. 60 Enquiries across all 13 canonical statuses
    const insertEnq = tdb.prepare(
      `INSERT INTO enquiries (reference_number, type, full_name, email, phone, destination, package_id, departure_city, travel_date, adults, children, budget_min, budget_max, travel_style, message, contact_preference, consent_given, status, priority, source, customer_id, assigned_to_user_id, whatsapp_opt_in, first_response_at, last_activity_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertAct = tdb.prepare(
      'INSERT INTO lead_activities (enquiry_ref, customer_id, event_type, actor_type, actor_email, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    const enqRefs: Array<{ ref: string; cust: (typeof custRows)[number]; pkg: (typeof allPkgRefs)[number]; assignee: number }> = [];
    for (let i = 0; i < 60; i++) {
      const cust = custRows[i];
      const pkg = allPkgRefs[i % allPkgRefs.length];
      const status = i < 25 ? 'converted' : i < 35 ? 'quotation_sent' : LEAD_STATUSES[i % LEAD_STATUSES.length];
      const priority = LEAD_PRIORITIES[i % LEAD_PRIORITIES.length];
      const source = LEAD_SOURCES[i % (LEAD_SOURCES.length - 1)];
      const assignee = consultantIds[i % consultantIds.length];
      const created = daysAgoIso(65 - i, 9 + (i % 8));
      const firstResp = status === 'new' ? null : daysAgoIso(65 - i, 11 + (i % 6));
      const ref = `AJ-DEMO-${String(1001 + i)}`;
      const type = i % 4 === 0 ? 'itinerary' : i % 4 === 1 ? 'package' : i % 4 === 2 ? 'contact' : 'callback';
      insertEnq.run(
        ref, type, cust.name, cust.email, cust.phone, pkg.destName, pkg.id,
        ['Mumbai', 'Delhi', 'Bengaluru', 'Pune'][i % 4], futureDateStr(45 + i * 2).slice(0, 7),
        2 + (i % 3), i % 5 === 0 ? 1 : 0, Math.round(pkg.price * 0.8), Math.round(pkg.price * 1.4),
        travelStyles[i % travelStyles.length].title,
        `Sample demo enquiry for ${pkg.title} (synthetic record).`,
        cust.pref, status, priority, source, cust.id, assignee, cust.pref === 'WhatsApp' ? 1 : 0,
        firstResp, firstResp || created, created, firstResp || created,
      );
      insertAct.run(ref, cust.id, 'enquiry_submitted', 'customer', cust.email, `Demo enquiry received via ${source}.`, created);
      if (firstResp) insertAct.run(ref, cust.id, 'lead_assigned', 'system', 'system', `Assigned to demo consultant #${assignee}.`, firstResp);
      enqRefs.push({ ref, cust, pkg, assignee });
    }

    // 9. 35 Quotations (exact minor-unit totals via computeQuotationTotals!) + 25 Bookings + consistent simulated payments
    const insertQ = tdb.prepare(
      `INSERT INTO quotations (reference_number, version, enquiry_ref, customer_id, package_id, assigned_to_user_id, title, destinations_json, travel_start_date, travel_end_date, adults, children, itinerary_json, accommodations_json, transportation, experiences_json, inclusions_json, exclusions_json, currency, line_items_json, subtotal_minor, discount_minor, tax_label, tax_rate_bps, tax_minor, total_minor, deposit_minor, balance_minor, valid_until, terms, status, delivery_status, accepted_at, accepted_version, accepted_name, accepted_consent, created_at)
       VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', 'Private chauffeur transfers (Demo)', '[]', ?, ?, 'INR', ?, ?, ?, '', 0, 0, ?, ?, ?, ?, 'Demo quotation — indicative pricing only, no real reservation.', ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertB = tdb.prepare(
      `INSERT INTO bookings (reference_number, customer_id, enquiry_ref, quotation_id, quotation_ref, quotation_version, destination, travel_start_date, travel_end_date, adults, children, itinerary_snapshot_json, currency, total_minor, amount_received_minor, refunded_minor, outstanding_minor, payment_status, booking_status, supplier_confirmed, assigned_to_user_id, notes, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?, ?, ?, ?, ?, 'Simulated demo booking — no live supplier reservation.', ?)`,
    );
    const insertSch = tdb.prepare(
      'INSERT INTO payment_schedules (booking_id, label, due_date, currency, expected_minor, paid_minor, status, sort_order) VALUES (?, ?, ?, \'INR\', ?, ?, ?, ?)',
    );
    const insertPay = tdb.prepare(
      `INSERT INTO payments (reference_number, booking_id, schedule_id, customer_id, provider, provider_order_id, provider_payment_id, currency, expected_minor, received_minor, refunded_minor, status, method, is_verified, receipt_number, offline_note, created_at)
       VALUES (?, ?, ?, ?, 'demo_simulated', ?, ?, 'INR', ?, ?, ?, ?, ?, 0, ?, 'Simulated demo transaction — no real money charged.', ?)`,
    );

    for (let i = 0; i < 35; i++) {
      const enq = enqRefs[i];
      const adults = 2 + (i % 3);
      const children = i % 5 === 0 ? 1 : 0;
      const perPersonMinor = enq.pkg.price * 100;
      const transferMinor = 15000 * 100;
      const discountMinor = i % 3 === 0 ? 5000 * 100 : 0;
      const rawItems = [
        { category: 'accommodation' as const, description: `${enq.pkg.title} stay & curation`, basis: 'per_person' as const, quantity: 1, unitAmountMinor: perPersonMinor, included: true },
        { category: 'transportation' as const, description: 'Private airport & intercity transfers', basis: 'fixed_group' as const, quantity: 1, unitAmountMinor: transferMinor, included: true },
      ];
      const preliminary = computeQuotationTotals({ lineItems: rawItems, adults, children, discountMinor, taxRateBps: 0 });
      const depositMinor = Math.round(preliminary.totalMinor * 0.4);
      const totals = computeQuotationTotals({ lineItems: rawItems, adults, children, discountMinor, taxRateBps: 0, depositMinor });
      const isAccepted = i < 25;
      const qStatus = isAccepted ? 'accepted' : i < 30 ? 'sent' : i < 33 ? 'viewed' : 'draft';
      const qRef = `QT-DEMO-${String(2001 + i)}`;
      const start = futureDateStr(50 + i * 3);
      const end = futureDateStr(50 + i * 3 + enq.pkg.days);
      const created = daysAgoIso(35 - i);
      const itin = [{ day: 1, title: `Welcome to ${enq.pkg.destName}`, description: 'Private arrival transfer and relaxed evening.' }];

      const qId = Number(
        insertQ.run(
          qRef, enq.ref, enq.cust.id, enq.pkg.id, enq.assignee, enq.pkg.title,
          JSON.stringify([enq.pkg.destName]), start, end, adults, children, JSON.stringify(itin),
          JSON.stringify(['Boutique stays', 'Daily breakfast', 'Private transfers']),
          JSON.stringify(['Airfare', 'Personal expenses']),
          JSON.stringify(totals.lineItems), totals.subtotalMinor, totals.discountMinor,
          totals.totalMinor, totals.depositMinor, totals.balanceMinor, futureDateStr(15 + i),
          qStatus, qStatus === 'draft' ? 'not_sent' : 'demo_simulated',
          isAccepted ? created : null, isAccepted ? 1 : null, isAccepted ? enq.cust.name : null, isAccepted ? 1 : 0, created,
        ).lastInsertRowid,
      );

      if (isAccepted) {
        const bRef = `BK-DEMO-${String(3001 + i)}`;
        // 8 paid fully, 10 deposit paid, 7 awaiting payment
        const receivedMinor = i < 8 ? totals.totalMinor : i < 18 ? totals.depositMinor : 0;
        const refundedMinor = i === 0 ? Math.round(totals.depositMinor * 0.25) : 0;
        const outstandingMinor = totals.totalMinor - receivedMinor;
        const payStatus = refundedMinor > 0 ? 'partially_refunded' : outstandingMinor === 0 ? 'paid' : receivedMinor > 0 ? 'partially_paid' : 'unpaid';
        const bookStatus = i < 5 ? 'confirmed' : i < 18 ? 'supplier_confirmation_pending' : 'awaiting_payment';
        const supplierConfirmed = i < 5 ? 1 : 0;

        const bId = Number(
          insertB.run(
            bRef, enq.cust.id, enq.ref, qId, qRef, enq.pkg.destName, start, end, adults, children,
            JSON.stringify(itin), totals.totalMinor, receivedMinor, refundedMinor, outstandingMinor,
            payStatus, bookStatus, supplierConfirmed, enq.assignee, created,
          ).lastInsertRowid,
        );

        const s1Id = Number(insertSch.run(bId, 'Initial deposit (40%)', futureDateStr(10 + i), totals.depositMinor, Math.min(receivedMinor, totals.depositMinor), receivedMinor >= totals.depositMinor ? 'paid' : 'pending', 1).lastInsertRowid);
        insertSch.run(bId, 'Remaining balance (60%)', start, totals.balanceMinor, Math.max(0, receivedMinor - totals.depositMinor), receivedMinor >= totals.totalMinor ? 'paid' : 'pending', 2);

        if (receivedMinor > 0) {
          insertPay.run(
            `PAY-DEMO-${String(4001 + i)}`, bId, i < 8 ? null : s1Id, enq.cust.id,
            `order_demo_${4001 + i}`, `pay_demo_${4001 + i}`, receivedMinor, receivedMinor, refundedMinor,
            refundedMinor > 0 ? 'partially_refunded' : 'captured', 'demo_card', `RCPT-DEMO-${4001 + i}`, created,
          );
        }
      }
    }

    // 10. 25 Follow-up Tasks
    const insertTask = tdb.prepare(
      'INSERT INTO crm_tasks (enquiry_ref, customer_id, assigned_to_user_id, created_by_user_id, task_type, title, notes, priority, due_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (let i = 0; i < 25; i++) {
      const enq = enqRefs[i];
      const overdue = i < 4;
      insertTask.run(
        enq.ref, enq.cust.id, enq.assignee, staffIds[0],
        i % 3 === 0 ? 'follow_up_quotation' : i % 3 === 1 ? 'prepare_itinerary' : 'contact_customer',
        `Follow up: ${enq.cust.name} (${enq.pkg.destName})`,
        'Synthetic demo task ready to edit or complete.',
        overdue ? 'high' : 'normal',
        overdue ? daysAgoIso(2 + i) : new Date(Date.now() + (i + 1) * 86_400_000).toISOString(),
        i > 20 ? 'completed' : 'pending',
      );
    }

    // 11. 20 Communication History Messages (all demo_simulated)
    const insertMsg = tdb.prepare(
      `INSERT INTO messages (enquiry_ref, customer_id, channel, direction, purpose, template_key, recipient, subject, body_preview, provider, provider_message_id, status, sent_by_user_id, is_unread, created_at)
       VALUES (?, ?, ?, ?, 'transactional', ?, ?, ?, ?, 'demo_simulated', ?, ?, ?, ?, ?)`,
    );
    for (let i = 0; i < 20; i++) {
      const enq = enqRefs[i];
      const ch = i % 2 === 0 ? 'email' : 'whatsapp';
      const inbound = i % 4 === 3;
      insertMsg.run(
        enq.ref, enq.cust.id, ch, inbound ? 'inbound' : 'outbound',
        ch === 'email' ? 'enquiry_acknowledgement' : 'enquiry_welcome',
        ch === 'email' ? enq.cust.email : enq.cust.phone,
        ch === 'email' ? `Your ${enq.pkg.destName} journey brief` : '',
        inbound ? `Thank you — we would love to adjust the hotel tier (demo).` : `Simulated ${ch} message sent for ${enq.ref} (demo mode).`,
        `demo-msg-${5001 + i}`, inbound ? 'delivered' : i % 5 === 0 ? 'read' : 'delivered',
        inbound ? null : enq.assignee, inbound && i < 12 ? 1 : 0, daysAgoIso(20 - i),
      );
    }

    // 12. 12 Notifications & Audit Logs & Newsletter & Settings
    const insertNotif = tdb.prepare(
      'INSERT INTO notifications (user_id, event_type, title, body, entity_type, entity_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (let i = 0; i < 12; i++) {
      insertNotif.run(staffIds[0], i % 2 === 0 ? 'enquiry_received' : 'quotation_accepted', `Demo alert: ${enqRefs[i].ref}`, `${enqRefs[i].cust.name} · ${enqRefs[i].pkg.destName}`, 'enquiry', enqRefs[i].ref, i > 5 ? 1 : 0, daysAgoIso(12 - i));
    }
    const insertAudit = tdb.prepare(
      'INSERT INTO audit_logs (actor_user_id, actor_email, action, entity_type, entity_id, metadata_json, request_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (let i = 0; i < 16; i++) {
      insertAudit.run(staffIds[0], 'demo-admin@example.com', ['quotation.published', 'destination.updated', 'lead.updated', 'package.updated'][i % 4], 'demo_record', `DEMO-${i + 1}`, '{}', `req-demo-${i + 1}`, daysAgoIso(16 - i));
    }
    const insertNl = tdb.prepare(
      'INSERT INTO newsletter_subscriptions (email, consent_given, consent_at, status, unsubscribe_token_hash) VALUES (?, 1, ?, \'subscribed\', ?)',
    );
    for (let i = 0; i < 15; i++) {
      insertNl.run(`reader${i + 1}@example.com`, daysAgoIso(30 - i), randomBytes(16).toString('hex'));
    }

    const insertSetting = tdb.prepare('INSERT OR REPLACE INTO business_settings (key, value_json) VALUES (?, ?)');
    insertSetting.run('brand_name', JSON.stringify('Aurelia Journeys (Demo Sandbox)'));
    insertSetting.run('sample_mode', JSON.stringify(true));
    insertSetting.run('default_currency', JSON.stringify('INR'));
    insertSetting.run('business_timezone', JSON.stringify('Asia/Kolkata'));
    insertSetting.run('contact_info', JSON.stringify({ email: 'concierge@example.com', phone: '+91 00000 00000 (Demo)', note: 'Synthetic demo contact details only.' }));
    insertSetting.run('verified_social_links', JSON.stringify({ instagram: 'https://example.com/aurelia-demo' }));

    // 13. Enable Workflow E in demo so clients see quotation follow-up automation
    tdb.prepare("UPDATE automation_workflows SET enabled = 1 WHERE key = 'quotation_followup_task'").run();

    // 14. Demo Bonus Presentation Tables (Experiences, Accommodations, Homepage CMS, SEO Meta)
    const insertExp = tdb.prepare('INSERT INTO demo_experiences (id, title, category, destination_id, duration, price_from_inr, summary, image, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, \'published\')');
    travelStyles.forEach((s, i) => {
      insertExp.run(`exp-${s.id}`, `${s.title} Immersion`, s.title, allDests[i % allDests.length].id, `${2 + (i % 4)} hours`, 12500 + i * 4500, s.description, s.image);
    });

    const insertAcc = tdb.prepare('INSERT INTO demo_accommodations (id, name, destination_id, tier, room_style, nightly_inr, amenities, status) VALUES (?, ?, ?, ?, ?, ?, ?, \'published\')');
    const tiers = ['Luxury Reserve', 'Heritage Boutique', 'Private Pool Villa', 'Alpine Chalet'];
    for (let i = 0; i < 12; i++) {
      const d = allDests[i];
      insertAcc.run(`acc-${d.id}`, `The ${d.name} Sanctuary (Demo)`, d.id, tiers[i % tiers.length], 'Suite with private terrace', 28000 + i * 6500, 'Breakfast, Spa access, Airport transfer');
    }

    tdb.prepare(
      'INSERT INTO demo_homepage_cms (id, announcement, hero_eyebrow, hero_headline, hero_subcopy, featured_destination_id, show_seasonal_strip) VALUES (1, ?, ?, ?, ?, ?, 1)',
    ).run(
      'Demo Preview — Changes saved in Demo Admin appear here immediately without affecting production.',
      'BESPOKE PRIVATE TRAVEL · DEMO PREVIEW',
      'Beyond destinations. Into extraordinary.',
      'This isolated preview reads directly from your demonstration session database.',
      'santorini',
    );

    const insertSeo = tdb.prepare('INSERT INTO demo_seo_meta (route, meta_title, meta_description, robots_directive, canonical_note) VALUES (?, ?, ?, ?, ?)');
    [
      ['/', 'Beyond destinations. Into extraordinary. | Aurelia Journeys', 'Luxury tailor-made journeys across 20 curated destinations.', 'index, follow', 'Canonical root'],
      ['/destinations', 'Explore destinations | Aurelia Journeys', 'Browse domestic and international luxury regions.', 'index, follow', 'Query params stripped'],
      ['/packages', 'Curated journeys | Aurelia Journeys', 'Compare indicative INR travel packages by style and length.', 'index, follow', 'Query params stripped'],
      ['/experiences', 'Travel experiences | Aurelia Journeys', 'Explore honeymoon, wellness, heritage and slow travel themes.', 'index, follow', 'Static canonical'],
      ['/journal', 'Travel journal | Aurelia Journeys', 'Editorial field notes and seasonal planning guides.', 'index, follow', 'Static canonical'],
      ['/plan-your-trip', 'Design your journey | Aurelia Journeys', 'Multi-step personalized trip consultation wizard.', 'index, follow', 'Static canonical'],
      ['/admin', 'Operations Console | Aurelia Journeys', 'Private staff administrative workspace.', 'noindex, nofollow', 'Header + meta protected'],
      ['/demo-login', 'Explore Super Admin Demo | Aurelia Journeys', 'Isolated interactive demonstration login.', 'noindex, nofollow', 'Excluded from sitemap'],
      ['/demo-preview', 'Demo Website Preview | Aurelia Journeys', 'Session-isolated CMS preview.', 'noindex, nofollow', 'Excluded from sitemap'],
    ].forEach((r) => insertSeo.run(...r));
  });

  seedTx.immediate();
  tdb.pragma('wal_checkpoint(TRUNCATE)');
  tdb.close();
}
