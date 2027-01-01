import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { saveEnquiry, saveItineraryRequest } from './database/enquiries';
import { enquirySchema, itinerarySchema } from './validation/enquiry';

const app = express();
const port = Number(process.env.PORT || 3001);
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
const allowedOrigins = new Set((process.env.CORS_ORIGIN || '').split(',').map(value => value.trim()).filter(Boolean));
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(origin && allowedOrigins.has(origin) ? 204 : 403);
  next();
});
app.use(express.json({ limit: '32kb' }));

const submissionLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many requests. Please try again in a little while.' } });
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'aurelia-enquiries' }));
app.post('/api/enquiries', submissionLimit, (req, res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please review the highlighted details.', fields: parsed.error.flatten().fieldErrors });
  if (parsed.data.website) return res.status(400).json({ error: 'Unable to submit this request.' });
  try {
    const saved = saveEnquiry(parsed.data);
    return res.status(201).json({ received: true, ...saved });
  } catch {
    return res.status(500).json({ error: 'We could not save your enquiry. Please try again.' });
  }
});
app.post('/api/itinerary-requests', submissionLimit, (req, res) => {
  const parsed = itinerarySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please review the trip details.', fields: parsed.error.flatten() });
  if (parsed.data.enquiry.website) return res.status(400).json({ error: 'Unable to submit this request.' });
  try { return res.status(201).json({ received: true, ...saveItineraryRequest(parsed.data) }); }
  catch { return res.status(500).json({ error: 'We could not save your trip request. Please try again.' }); }
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static('dist', { maxAge: '1h', setHeaders: (res, filePath) => {
    if (filePath.includes('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } }));
  app.get('*', (req, res, next) => req.path.startsWith('/api') ? next() : res.sendFile('index.html', { root: 'dist' }));
}
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof z.ZodError) return res.status(400).json({ error: 'Invalid request.' });
  return res.status(500).json({ error: 'A server error occurred.' });
});

app.listen(port, () => { console.log(`Aurelia API listening on ${port}`); });
