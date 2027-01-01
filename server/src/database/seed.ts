import { destinationExtras } from '../../../src/data/destinationExtras';
import { packageRoutes, packageSpecificFaqs } from '../../../src/data/packageRoutes';
import { articles, destinations, packages, travelStyles, verifiedSocialLinks } from '../../../src/data/travel';
import { db } from './db';

export interface SeedReport {
  before: Record<string, number>;
  after: Record<string, number>;
}

function getCounts(): Record<string, number> {
  const tables = [
    'destinations',
    'travel_packages',
    'travel_categories',
    'journal_articles',
    'business_settings',
    'media_assets',
  ];
  return Object.fromEntries(
    tables.map((t) => [t, (db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get() as { c: number }).c]),
  );
}

/**
 * Safe, repeatable, non-destructive seed migration.
 * Uses INSERT OR IGNORE so existing edited records are never overwritten.
 */
export function runIdempotentSeed(): SeedReport {
  const before = getCounts();

  const insertDest = db.prepare(`
    INSERT OR IGNORE INTO destinations
      (id, slug, name, country, region, domestic, image, tagline, intro, best_time, duration, experiences_json, tip, styles_json, coordinates, practical_json, status, sort_order)
    VALUES
      (@id, @slug, @name, @country, @region, @domestic, @image, @tagline, @intro, @best_time, @duration, @experiences_json, @tip, @styles_json, @coordinates, @practical_json, 'published', @sort_order)
  `);

  const insertPkg = db.prepare(`
    INSERT OR IGNORE INTO travel_packages
      (id, slug, title, destination_id, country, region, type, duration_days, duration_nights, price_from_inr, currency, category, travel_styles_json, hero_image, gallery_json, highlights_json, inclusions_json, exclusions_json, itinerary_json, route_json, hotel_category, transfer_included, meals_included, flight_included, visa_information, faq_json, featured, sample_pricing, summary, status, sort_order)
    VALUES
      (@id, @slug, @title, @destination_id, @country, @region, @type, @duration_days, @duration_nights, @price_from_inr, @currency, @category, @travel_styles_json, @hero_image, @gallery_json, @highlights_json, @inclusions_json, @exclusions_json, @itinerary_json, @route_json, @hotel_category, @transfer_included, @meals_included, @flight_included, @visa_information, @faq_json, @featured, @sample_pricing, @summary, 'published', @sort_order)
  `);

  const insertCategory = db.prepare(`
    INSERT OR IGNORE INTO travel_categories (id, title, description, image, sort_order, status)
    VALUES (@id, @title, @description, @image, @sort_order, 'published')
  `);

  const insertArticle = db.prepare(`
    INSERT OR IGNORE INTO journal_articles (slug, title, category, image, reading_time, excerpt, body_json, tips_json, status)
    VALUES (@slug, @title, @category, @image, @reading_time, @excerpt, @body_json, @tips_json, 'published')
  `);

  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO business_settings (key, value_json) VALUES (?, ?)
  `);

  const insertMedia = db.prepare(`
    INSERT OR IGNORE INTO media_assets (storage_key, filename, mime_type, byte_size, alt_text, is_conceptual, status)
    VALUES (?, ?, 'image/jpeg', 0, ?, ?, 'active')
  `);

  const tx = db.transaction(() => {
    destinations.forEach((d, idx) => {
      insertDest.run({
        id: d.id,
        slug: d.slug,
        name: d.name,
        country: d.country,
        region: d.region,
        domestic: d.domestic ? 1 : 0,
        image: d.image,
        tagline: d.tagline,
        intro: d.intro,
        best_time: d.bestTime,
        duration: d.duration,
        experiences_json: JSON.stringify(d.experiences),
        tip: d.tip,
        styles_json: JSON.stringify(d.styles),
        coordinates: d.coordinates,
        practical_json: JSON.stringify(destinationExtras[d.id] || null),
        sort_order: idx,
      });
      const isGen = d.image.includes('/hero/') || d.image.includes('/editorial/');
      insertMedia.run(d.image, d.image.split('/').pop() || d.image, `${d.name} (${d.country})`, isGen ? 1 : 0);
    });

    packages.forEach((p, idx) => {
      const mergedFaqs = [...(packageSpecificFaqs[p.id] || []), ...p.faq];
      insertPkg.run({
        id: p.id,
        slug: p.slug,
        title: p.title,
        destination_id: p.destinationId,
        country: p.country,
        region: p.region,
        type: p.type,
        duration_days: p.durationDays,
        duration_nights: p.durationNights,
        price_from_inr: p.priceFromINR,
        currency: p.currency,
        category: p.category,
        travel_styles_json: JSON.stringify(p.travelStyles),
        hero_image: p.heroImage,
        gallery_json: JSON.stringify(p.gallery),
        highlights_json: JSON.stringify(p.highlights),
        inclusions_json: JSON.stringify(p.inclusions),
        exclusions_json: JSON.stringify(p.exclusions),
        itinerary_json: JSON.stringify(p.dayWiseItinerary),
        route_json: JSON.stringify(packageRoutes[p.id] || []),
        hotel_category: p.hotelCategory,
        transfer_included: p.transferIncluded ? 1 : 0,
        meals_included: p.mealsIncluded,
        flight_included: p.flightIncluded ? 1 : 0,
        visa_information: p.visaInformation,
        faq_json: JSON.stringify(mergedFaqs),
        featured: p.featured ? 1 : 0,
        sample_pricing: p.samplePricing ? 1 : 0,
        summary: p.summary,
        sort_order: idx,
      });
    });

    travelStyles.forEach((s, idx) => {
      insertCategory.run({
        id: s.id,
        title: s.title,
        description: s.description,
        image: s.image,
        sort_order: idx,
      });
    });

    articles.forEach((a) => {
      insertArticle.run({
        slug: a.slug,
        title: a.title,
        category: a.category,
        image: a.image,
        reading_time: a.readingTime,
        excerpt: a.excerpt,
        body_json: JSON.stringify(a.body),
        tips_json: JSON.stringify(a.tips),
      });
    });

    // Register Phase 04/13 bespoke gallery & social sharing assets honestly as conceptual generated imagery
    Object.entries(destinationExtras).forEach(([, extra]) => {
      extra.gallery.forEach((g) => {
        const isGen = /hero\/|editorial\/|kashmir-dal-lake|kerala-munnar-tea|rajasthan-courtyard|ladakh-pangong|paris-seine-twilight|dubai-desert-dunes|vietnam-karst-dawn|thailand-andaman-dawn|singapore-gardens-dusk|goa-heritage-lane|nz-milford-dawn|andaman-radhanagar/.test(g.src);
        insertMedia.run(g.src, g.src.split('/').pop() || g.src, g.alt, isGen ? 1 : 0);
      });
    });
    insertMedia.run('/images/social/aurelia-og-default.jpg', 'aurelia-og-default.jpg', 'Aurelia Journeys Open Graph social preview (1200x630)', 1);

    insertSetting.run('brand_name', JSON.stringify('Aurelia Journeys'));
    insertSetting.run('sample_mode', JSON.stringify(true));
    insertSetting.run('default_currency', JSON.stringify('INR'));
    insertSetting.run('verified_social_links', JSON.stringify(verifiedSocialLinks));
    insertSetting.run('contact_info', JSON.stringify({ phone: null, email: null, address: null, whatsapp: null }));
  });

  tx();
  const after = getCounts();
  return { before, after };
}
