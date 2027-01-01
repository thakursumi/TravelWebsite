import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = process.env.APP_URL || 'http://127.0.0.1:5174';
const browser = await chromium.launch({ headless: true });
const errors = [];
const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
desktop.on('pageerror', error => errors.push(error.message));
desktop.on('console', message => { if (message.type() === 'error' && !message.text().includes('fonts.googleapis.com')) errors.push(message.text()); });

try {
  await desktop.goto(origin, { waitUntil: 'networkidle' });
  assert.match(await desktop.locator('h1').first().innerText(), /The world is yours/);
  await desktop.screenshot({ path: '/tmp/aurelia-home-desktop.png' });
  const homeHeight = await desktop.evaluate(() => document.documentElement.scrollHeight);
  for (let top = 0; top < homeHeight; top += 720) {
    await desktop.evaluate(y => window.scrollTo(0, y), top);
    await desktop.waitForTimeout(100);
  }
  await desktop.evaluate(() => window.scrollTo(0, 0));
  await desktop.waitForTimeout(700);
  await desktop.screenshot({ path: '/tmp/aurelia-home-full.png', fullPage: true });
  const brokenHomeImages = await desktop.locator('img').evaluateAll(images => images.filter(image => image.complete && image.naturalWidth === 0).map(image => image.currentSrc));
  assert.deepEqual(brokenHomeImages, [], `broken home images: ${brokenHomeImages.join(', ')}`);
  assert.equal(await desktop.locator('html').evaluate(el => el.scrollWidth <= window.innerWidth), true, 'desktop homepage has no horizontal overflow');

  await desktop.getByRole('button', { name: 'Next destination' }).click();
  assert.equal(await desktop.locator('.hero-location strong').innerText(), 'Bali');
  await desktop.locator('select[name="destination"]').selectOption('Bali');
  await desktop.locator('select[name="month"]').selectOption('May');
  await desktop.locator('select[name="style"]').selectOption('Honeymoon');
  await desktop.locator('select[name="budget"]').selectOption('100k-200k');
  await desktop.getByRole('button', { name: /Find my journey/ }).click();
  await desktop.waitForURL(/\/packages\?/);
  await desktop.locator('.package-filter-top').waitFor();
  const initialCardCount = await desktop.locator('.package-card').count();
  assert.equal(initialCardCount, 1, `journey finder applies destination, month, style and budget (${desktop.url()}, ${initialCardCount} results)`);
  await desktop.locator('.package-title').first().click();
  await desktop.waitForURL(/\/packages\/romantic-bali-escape/);
  await desktop.locator('.package-detail-hero').waitFor();
  await desktop.waitForTimeout(500);
  await desktop.screenshot({ path: '/tmp/aurelia-package-detail.png' });
  assert.equal(await desktop.locator('.itinerary-day').count(), 6, 'Bali itinerary contains six days');
  await desktop.getByRole('button', { name: 'Open photo gallery' }).click();
  assert.equal(await desktop.getByRole('dialog', { name: 'Journey photo gallery' }).count(), 1);
  await desktop.keyboard.press('Escape');
  await desktop.locator('button.save-inline').click();
  await desktop.getByRole('button', { name: /Saved journeys/ }).click();
  assert.equal(await desktop.getByRole('dialog', { name: 'Saved journeys' }).getByText('Romantic Bali Escape').count(), 1);
  await desktop.getByRole('dialog', { name: 'Saved journeys' }).getByRole('button', { name: 'Close saved journeys' }).click();

  const enquiry = desktop.locator('form.enquiry-form');
  await enquiry.scrollIntoViewIfNeeded();
  await enquiry.locator('#enquiry-name').fill('Browser QA');
  await enquiry.locator('#enquiry-phone').fill('+91 9876543210');
  await enquiry.locator('#enquiry-email').fill('browser-qa@example.test');
  await enquiry.locator('.consent-check input').check();
  await enquiry.getByRole('button', { name: /Send enquiry/ }).click();
  await assertEventually(desktop, /Your enquiry has been saved/);

  await desktop.goto(`${origin}/plan-your-trip`, { waitUntil: 'networkidle' });
  await desktop.locator('.destination-choice').filter({ hasText: 'Bali' }).click();
  await desktop.getByRole('button', { name: 'Continue' }).click();
  await desktop.locator('input[type="month"]').fill('2026-11');
  await desktop.getByRole('button', { name: 'Continue' }).click();
  await desktop.locator('input[placeholder="e.g. Mumbai"]').fill('Mumbai');
  await desktop.getByRole('button', { name: 'Continue' }).click();
  await desktop.getByRole('button', { name: 'Romantic' }).click();
  await desktop.getByRole('button', { name: 'Luxury' }).click();
  await desktop.getByRole('button', { name: 'Continue' }).click();
  await desktop.locator('.planner-budget-grid button').nth(1).click();
  await desktop.getByRole('button', { name: 'Continue' }).click();
  await desktop.locator('.planner-notes textarea').fill('Private villa, slow mornings and local food.');
  await desktop.getByRole('button', { name: 'Continue' }).click();
  await desktop.locator('input[placeholder="Full name"]').fill('Planner QA');
  await desktop.locator('input[placeholder="+91"]').fill('+91 9876543210');
  await desktop.locator('.planner-input-row input[placeholder="you@example.com"]').fill('planner-qa@example.test');
  await desktop.locator('.consent-check input').check();
  await desktop.getByRole('button', { name: 'Continue' }).click();
  await desktop.locator('.planner-review').waitFor({ timeout: 5000 });
  assert.equal(await desktop.locator('.planner-review').count(), 1, 'planner reaches review step');
  await desktop.getByRole('button', { name: 'Send my enquiry' }).click();
  await desktop.locator('.planner-success').waitFor({ timeout: 10000 });
  assert.match(await desktop.locator('.planner-success').innerText(), /YOUR ENQUIRY HAS BEEN RECEIVED/);

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.goto(origin, { waitUntil: 'networkidle' });
  await mobile.screenshot({ path: '/tmp/aurelia-home-mobile.png' });
  assert.equal(await mobile.locator('html').evaluate(el => el.scrollWidth <= window.innerWidth), true, 'mobile homepage has no horizontal overflow');
  await mobile.getByRole('button', { name: 'Open navigation' }).click();
  assert.equal(await mobile.getByRole('dialog', { name: 'Navigation' }).count(), 1, 'mobile navigation opens');
  assert.equal(await mobile.locator('body').evaluate(el => getComputedStyle(el).overflow), 'hidden', 'mobile navigation locks page scrolling');
  await mobile.getByRole('dialog', { name: 'Navigation' }).getByRole('link', { name: /Destinations/ }).click();
  await mobile.locator('.destination-list-grid').waitFor();
  assert.equal(await mobile.locator('.destination-list-grid .destination-card').count(), 17, 'mobile destination discovery renders all places');
  assert.equal(await mobile.locator('html').evaluate(el => el.scrollWidth <= window.innerWidth), true, 'destination page has no mobile overflow');
  await mobile.goto(`${origin}/packages`, { waitUntil: 'networkidle' });
  await mobile.locator('.package-filter-top').waitFor();
  await mobile.getByRole('button', { name: /Filter journeys/ }).click();
  assert.equal(await mobile.locator('.package-filters.is-open').count(), 1, 'mobile filters open');
  await mobile.locator('.package-filters select').first().selectOption('bali');
  assert.equal(await mobile.locator('.package-card').count(), 1, 'mobile destination filter changes results');
  assert.equal(await mobile.locator('html').evaluate(el => el.scrollWidth <= window.innerWidth), true, 'package listing has no mobile overflow');
  await mobile.goto(`${origin}/plan-your-trip`, { waitUntil: 'networkidle' });
  assert.equal(await mobile.locator('html').evaluate(el => el.scrollWidth <= window.innerWidth), true, 'planner has no mobile overflow');

  for (const route of ['/about','/experiences','/journal','/journal/slow-travel-bali','/contact','/privacy','/not-a-real-route']) {
    const response = await mobile.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, `${route} resolves through SPA fallback`);
    await mobile.locator('main h1').waitFor({ timeout: 10000 });
    assert.ok(await mobile.locator('main h1').count(), `${route} renders a heading`);
  }

  const detailRoutes = [
    ...[['bali','Bali'],['maldives','Maldives'],['japan','Japan'],['switzerland','Switzerland'],['italy','Amalfi Coast'],['france','France'],['dubai','Dubai'],['thailand','Thailand'],['vietnam','Vietnam'],['singapore','Singapore'],['kashmir','Kashmir'],['kerala','Kerala'],['rajasthan','Rajasthan'],['goa','Goa'],['ladakh','Ladakh'],['andaman','Andaman Islands'],['new-zealand','New Zealand']].map(([slug,name])=>[`/destinations/${slug}`,`${name} journeys`]),
    ...[['romantic-bali-escape','Romantic Bali Escape'],['swiss-alpine-discovery','Swiss Alpine Discovery'],['japan-in-bloom','Japan in Bloom'],['maldives-private-paradise','Maldives Private Paradise'],['royal-rajasthan-retreat','Royal Rajasthan Retreat'],['enchanting-kashmir','Enchanting Kashmir'],['dubai-luxe-experience','Dubai Luxe Experience'],['kerala-slow-living','Kerala Slow Living'],['amalfi-by-the-sea','Amalfi by the Sea'],['paris-at-your-pace','Paris at Your Pace'],['thailand-island-notes','Thailand Island Notes'],['vietnam-between-the-bays','Vietnam Between the Bays'],['singapore-city-garden','Singapore, City & Garden'],['goa-slow-coast','Goa, Slow Coast'],['ladakh-open-skies','Ladakh, Open Skies'],['andaman-blue-hour','Andaman Blue Hour'],['santorini-white-and-blue','Santorini, White & Blue'],['new-zealand-southern-light','New Zealand, Southern Light']].map(([slug,title])=>[`/packages/${slug}`,title]),
    ...[['slow-travel-bali','The Art of Slow Travel in Bali'],['first-timer-japan','A First-Timer’s Guide to Japan'],['switzerland-by-rail','Why Switzerland Feels Like a Dream'],['kashmir-in-the-morning','Kashmir, Before the Valley Wakes'],['the-quiet-side-of-paris','Finding the Quiet Side of Paris'],['kerala-waterways','A Day Written by the Backwaters']].map(([slug,title])=>[`/journal/${slug}`,title]),
  ];
  for (const [route,title] of detailRoutes) {
    const response = await mobile.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, `${route} resolves`);
    await mobile.waitForFunction(expected => document.title.startsWith(expected), title, { timeout: 10000 });
    assert.ok(await mobile.locator('main h1').count(), `${route} has a detail heading`);
  }

  for (const width of [320,375,430,768,1024,1440,1920]) {
    await mobile.setViewportSize({ width, height: 900 });
    for (const [route,selector] of [['/','.home-hero'],['/packages','.package-filter-top'],['/plan-your-trip','.planner-layout']]) {
      await mobile.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded' });
      await mobile.locator(selector).waitFor({ timeout: 10000 });
      assert.equal(await mobile.locator('html').evaluate(el => el.scrollWidth <= window.innerWidth), true, `${route} has no horizontal overflow at ${width}px`);
    }
  }
  assert.deepEqual(errors, [], `browser console errors: ${errors.join(' | ')}`);
  console.log('Browser smoke passed: home, journey finder, detail gallery, wishlist, enquiry persistence, itinerary planner, mobile navigation, filters, routes and responsive overflow.');
  console.log('Screenshots: /tmp/aurelia-home-desktop.png, /tmp/aurelia-home-full.png, /tmp/aurelia-home-mobile.png and /tmp/aurelia-package-detail.png');
} finally {
  await browser.close();
}

async function assertEventually(page, pattern) {
  try { await page.getByText(pattern).waitFor({ timeout: 10000 }); }
  catch (error) { console.error('Form status:', await page.locator('.api-error').allTextContents(), 'validation:', await page.locator('.field-error').allTextContents()); throw error; }
}
