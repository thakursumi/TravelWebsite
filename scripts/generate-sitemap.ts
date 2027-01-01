import { writeFileSync } from 'node:fs';
import { articles, destinations, packages } from '../src/data/travel';

const origin = (process.env.SITE_URL || 'https://travel-website-roan-seven.vercel.app').replace(/\/$/, '');
const routes = [
  '/',
  '/destinations',
  '/packages',
  '/experiences',
  '/plan-your-trip',
  '/about',
  '/journal',
  '/contact',
  '/privacy',
  ...destinations.map((d) => `/destinations/${d.slug}`),
  ...packages.map((p) => `/packages/${p.slug}`),
  ...articles.map((a) => `/journal/${a.slug}`),
];
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map((route) => `  <url><loc>${origin}${route}</loc></url>`).join('\n')}\n</urlset>\n`;
writeFileSync('public/sitemap.xml', xml);
writeFileSync(
  'public/robots.txt',
  `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /q/\nDisallow: /api/\nDisallow: /demo-login\nDisallow: /demo-admin\nDisallow: /demo-preview\nSitemap: ${origin}/sitemap.xml\n`,
);
