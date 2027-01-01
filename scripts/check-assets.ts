import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { articles, destinations, packages, travelStyles } from '../src/data/travel';

const referenced = new Set([
  ...destinations.map(item => item.image),
  ...travelStyles.map(item => item.image),
  ...articles.map(item => item.image),
  ...packages.flatMap(item => [item.heroImage, ...item.gallery]),
]);
const missing = [...referenced].filter(url => !existsSync(join('public', url.replace(/^\//, ''))));
const photos = (directory: string): number => readdirSync(directory).reduce((total, entry) => {
  const path = join(directory, entry);
  return total + (statSync(path).isDirectory() ? photos(path) : /\.(png|jpe?g|webp|avif)$/i.test(entry) ? 1 : 0);
}, 0);
const count = photos('public/images');
if (missing.length) throw new Error(`Missing referenced images: ${missing.join(', ')}`);
if (count < 25) throw new Error(`Expected at least 25 local photos; found ${count}`);
console.log(`${referenced.size} referenced image paths exist; ${count} local image files are available.`);
