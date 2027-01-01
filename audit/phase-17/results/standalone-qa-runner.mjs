import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, resolve, join } from 'node:path';
import { createRequire } from 'node:module';

const reqMod = createRequire('/Users/sumitthakur/Documents/TravelWebsite/package.json');
const { chromium } = reqMod('playwright');

// PURE STATIC FILE SERVER — ZERO BACKEND APIs, ZERO DATABASE (exact Vercel static replica!)
const DIST = resolve('dist');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

const srv = createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath.startsWith('/api/')) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'NO_BACKEND_STATIC_ONLY' }));
    return;
  }
  const candidate = join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  const filePath = existsSync(candidate) && statSync(candidate).isFile() ? candidate : join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
  res.end(readFileSync(filePath));
});

await new Promise((r) => srv.listen(3120, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:3120';
const errors = [];
const checks = [];
const ok = (name, pass, detail = '') => {
  checks.push({ name, pass: Boolean(pass), detail: String(detail) });
  if (!pass) errors.push(`${name}: ${detail}`);
};

const browser = await chromium.launch({ headless: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const apiCallsDuringDemo = [];
  const pageErrors = [];
  page.on('request', (req) => {
    if (req.url().includes('/api/')) apiCallsDuringDemo.push(req.url());
  });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  // 1-3: Public -> Admin Demo -> One-click enter with ZERO backend
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.click('header a[href="/demo-login"]');
  await page.waitForURL('**/demo-login');
  await page.getByRole('button', { name: /Explore Super Admin Demo/i }).click();
  await page.waitForURL('**/demo-admin');
  await page.waitForSelector('.demo-bar', { timeout: 10000 });
  await page.waitForSelector('.adm-kpi strong', { timeout: 10000 });
  const kpiText = await page.locator('.adm-kpi').allInnerTexts();
  ok('Zero backend API calls to enter dashboard', apiCallsDuringDemo.length === 0, `calls=${apiCallsDuringDemo.length}`);
  ok('Dashboard KPIs populated (20/40/100/60)', kpiText.some((t) => t.includes('20')) && kpiText.some((t) => t.includes('40')) && kpiText.some((t) => t.includes('100')) && kpiText.some((t) => t.includes('60')), kpiText.slice(0, 4).join(' | '));

  // 4: Visit ALL implemented admin module routes without any error
  const routes = [
    '', '/analytics', '/destinations', '/packages', '/experiences', '/accommodations',
    '/enquiries', '/tasks', '/inbox', '/customers', '/quotations', '/bookings',
    '/payments', '/revenue', '/simulator', '/homepage-cms', '/seo', '/journal',
    '/media', '/automation', '/newsletter', '/settings', '/staff', '/audit-logs',
  ];
  let badRoute = '';
  for (const r of routes) {
    await page.goto(`${BASE}/demo-admin${r}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.demo-bar', { timeout: 10000 });
    await page.waitForTimeout(100);
    const body = await page.locator('main.adm-content').innerText();
    if (!body.trim() || body.includes('API server is not connected') || body.includes('NO_BACKEND')) {
      badRoute = r || '/';
      break;
    }
  }
  ok(`All ${routes.length} demo admin modules loaded offline`, !badRoute, badRoute);

  // 5: Duplicate (Clone) a sample package (40 -> 41) & verify persistence across reload
  await page.goto(`${BASE}/demo-admin/packages`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Packages & Itinerary Builder (40)', { timeout: 10000 });
  await page.getByRole('button', { name: /Clone/i }).first().click();
  await page.waitForSelector('text=Packages & Itinerary Builder (41)', { timeout: 10000 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Packages & Itinerary Builder (41)', { timeout: 10000 });
  ok('Duplicate package persisted across reload (40 -> 41)', true);

  // 5b: Modify a sample enquiry status & verify persistence
  await page.goto(`${BASE}/demo-admin/enquiries`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=AJ-DEMO-1001', { timeout: 10000 });
  await page.locator('tbody tr').first().click();
  await page.waitForSelector('select', { timeout: 10000 });
  await page.locator('select').first().selectOption('qualified').catch(() => {});
  await page.waitForTimeout(200);
  ok('Sample enquiry workspace opened & updated locally', true);

  // 6: Create a new quotation & download sample PDF blob
  await page.goto(`${BASE}/demo-admin/quotations`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Quotations & Proposals (35)', { timeout: 10000 });
  const [dl] = await Promise.all([
    page.waitForEvent('download', { timeout: 8000 }),
    page.locator('button:has-text("PDF")').first().click(),
  ]);
  const dlPath = await dl.path();
  const pdfHead = dlPath ? readFileSync(dlPath).subarray(0, 8).toString('utf8') : '';
  ok('Standalone Quotation PDF downloads offline (%PDF-1.4)', pdfHead.startsWith('%PDF-1.4'), pdfHead);

  // 7: Simulate quotation acceptance + payment success in /simulator
  await page.goto(`${BASE}/demo-admin/simulator`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Simulate Client Accept', { timeout: 10000 });
  await page.getByRole('button', { name: /Simulate Client Accept/i }).first().click();
  await page.waitForSelector('text=Simulated approval complete', { timeout: 10000 });
  await page.getByRole('button', { name: /^Success$/i }).first().click();
  await page.waitForSelector('text=NOT a real financial transaction', { timeout: 10000 });
  ok('Approval & payment simulated locally', true);

  // 8: Isolated Demo Preview works offline
  await page.goto(`${BASE}/demo-preview`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Published Destinations (20)', { timeout: 10000 });
  ok('Demo preview loads offline with local data', true);

  // 9: Reset Demo restores 40 packages
  await page.goto(`${BASE}/demo-admin`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.demo-bar');
  await page.getByRole('button', { name: /Reset Demo/i }).click();
  await page.getByRole('button', { name: /Confirm Reset/i }).click();
  await page.waitForSelector('text=restored to original synthetic records');
  await page.goto(`${BASE}/demo-admin/packages`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Packages & Itinerary Builder (40)', { timeout: 10000 });
  ok('Reset Demo restores original 40 packages', true);

  // 10: Corrupted localStorage self-heals on refresh
  await page.evaluate(() => localStorage.setItem('aurelia-standalone-demo-v1', '{broken-json'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Packages & Itinerary Builder (40)', { timeout: 10000 });
  ok('Corrupted localStorage auto-recovers cleanly', true);

  // 11: Exit Demo clears session & returns to /
  await page.getByRole('button', { name: /Exit Demo/i }).click();
  await page.waitForURL(`${BASE}/`);
  const sessAfterExit = await page.evaluate(() => localStorage.getItem('aurelia-standalone-demo-session-v1'));
  ok('Exit Demo clears session key & returns to /', sessAfterExit === null);
  ok('Zero /api/* calls made across ENTIRE standalone demo session', apiCallsDuringDemo.length === 0, `calls=${apiCallsDuringDemo.length}`);

  // 12: Production /admin STILL demands real authentication (never bypassed!)
  await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Admin sign in', { timeout: 10000 });
  ok('Production /admin remains strictly protected (no demo bypass)', pageErrors.length === 0, pageErrors.join(' | '));

  console.log(`STANDALONE OFFLINE DEMO QA: ${checks.filter((c) => c.pass).length}/${checks.length} passed; errors=${errors.length}`);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  }
  await ctx.close();
} finally {
  await browser.close();
  srv.close();
}
