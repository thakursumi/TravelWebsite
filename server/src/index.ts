import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { checkDatabaseHealth, closeDatabase } from './database/db';
import { saveEnquiry, saveItineraryRequest } from './database/enquiries';
import { runIdempotentSeed } from './database/seed';
import demoRouter from './demo/demoRouter';
import { stopDemoCleanup } from './demo/demoSessions';
import adminRouter from './routes/admin';
import authRouter from './routes/auth';
import crmRouter from './routes/crm';
import portalRouter from './routes/portal';
import publicCatalogRouter from './routes/publicCatalog';
import revenueRouter from './routes/revenue';
import webhooksRouter from './routes/webhooks';
import { startJobRunner, stopJobRunner } from './services/jobRunner';
import { enquirySchema, itinerarySchema } from './validation/enquiry';

const app = express();
const port = Number(process.env.PORT || 3001);
const allowedOrigins = new Set(
  (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
);

if (process.env.AUTO_SEED === 'true') {
  const report = runIdempotentSeed();
  console.log(JSON.stringify({ event: 'auto_seed', ...report }));
}

if (process.env.TRUST_PROXY) {
  const raw = process.env.TRUST_PROXY.trim().toLowerCase();
  app.set('trust proxy', raw === 'true' ? 1 : Number.isNaN(Number(raw)) ? raw : Number(raw));
}

app.disable('x-powered-by');

app.use((req, res, next) => {
  const requestId = randomUUID();
  res.setHeader('X-Request-Id', requestId);
  res.locals.requestId = requestId;
  next();
});

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'", 'https://api.razorpay.com', ...allowedOrigins],
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        frameAncestors: ["'self'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
);

app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(origin && allowedOrigins.has(origin) ? 204 : 403);
  }
  next();
});

app.use(
  express.json({
    limit: '64kb',
    verify: (req, _res, buf) => {
      if ((req.url || '').startsWith('/api/webhooks/')) {
        (req as express.Request & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
      }
    },
  }),
);

const submissionLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again in a little while.' },
});

function logServerError(context: string, requestId: unknown, error: unknown) {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error(JSON.stringify({ level: 'error', context, requestId, message, time: new Date().toISOString() }));
}

const noIndex = (_req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
};
app.use(['/api', '/admin', '/q', '/demo-login', '/demo-admin', '/demo-preview'], noIndex);

app.get('/api/health', (_req, res) => {
  const dbOk = checkDatabaseHealth();
  return res.status(dbOk ? 200 : 503).json({
    status: dbOk ? 'ok' : 'degraded',
    service: 'aurelia-api',
    database: dbOk ? 'connected' : 'unavailable',
  });
});

// Serve OpenAPI spec only outside production (prevents exposing admin route schema publicly)
if (process.env.NODE_ENV !== 'production') {
  app.get('/api/docs.json', (_req, res) => {
    try {
      const spec = readFileSync(resolve('server/openapi.json'), 'utf8');
      res.setHeader('Content-Type', 'application/json');
      return res.send(spec);
    } catch {
      return res.status(404).json({ error: 'OpenAPI spec not found.' });
    }
  });
}

const noStore = (_req: express.Request, res: express.Response, next: express.NextFunction) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
};

// Defense-in-depth CSRF Origin verification for mutating browser requests
const csrfOriginGuard = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  const origin = req.get('origin');
  if (!origin) return next();
  try {
    const originHost = new URL(origin).host;
    const reqHost = req.get('host') || '';
    if (allowedOrigins.has(origin) || (reqHost && originHost === reqHost)) return next();
  } catch {
    // Fall through to 403
  }
  return res.status(403).json({ error: 'Cross-origin request rejected.' });
};

app.use('/api/demo', noStore, csrfOriginGuard, demoRouter);
app.use('/api/webhooks', noStore, webhooksRouter);
app.use('/api/portal', noStore, portalRouter);
app.use('/api/auth', noStore, csrfOriginGuard, authRouter);
app.use('/api/admin', noStore, csrfOriginGuard, revenueRouter);
app.use('/api/admin', noStore, csrfOriginGuard, crmRouter);
app.use('/api/admin', noStore, csrfOriginGuard, adminRouter);
app.use('/api', publicCatalogRouter);

app.post('/api/enquiries', submissionLimit, (req, res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Please review the highlighted details.',
      fields: parsed.error.flatten().fieldErrors,
    });
  }
  if (parsed.data.website.trim().length > 0) {
    return res.status(400).json({ error: 'Unable to submit this request.' });
  }
  try {
    const idemp = req.get('x-idempotency-key') || parsed.data.idempotencyKey;
    const { referenceNumber } = saveEnquiry({ ...parsed.data, ...(idemp ? { idempotencyKey: idemp } : {}) });
    return res.status(201).json({ received: true, referenceNumber });
  } catch (error) {
    logServerError('save_enquiry', res.locals.requestId, error);
    return res.status(500).json({ error: 'We could not save your enquiry. Please try again.' });
  }
});

app.post('/api/itinerary-requests', submissionLimit, (req, res) => {
  const parsed = itinerarySchema.safeParse(req.body);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const enquiryFields = parsed.error.issues.reduce<Record<string, string[]>>((acc, issue) => {
      const key = issue.path.join('.') || 'form';
      (acc[key] ||= []).push(issue.message);
      return acc;
    }, {});
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please review the trip details.',
      fields: Object.keys(enquiryFields).length ? enquiryFields : flattened.fieldErrors,
    });
  }
  if (parsed.data.enquiry.website.trim().length > 0) {
    return res.status(400).json({ error: 'Unable to submit this request.' });
  }
  try {
    const idemp = req.get('x-idempotency-key') || parsed.data.enquiry.idempotencyKey;
    const { referenceNumber } = saveItineraryRequest({
      ...parsed.data,
      enquiry: { ...parsed.data.enquiry, ...(idemp ? { idempotencyKey: idemp } : {}) },
    });
    return res.status(201).json({ received: true, referenceNumber });
  } catch (error) {
    logServerError('save_itinerary_request', res.locals.requestId, error);
    return res.status(500).json({ error: 'We could not save your trip request. Please try again.' });
  }
});

if (process.env.NODE_ENV === 'production') {
  app.use(
    express.static('dist', {
      maxAge: '1h',
      setHeaders: (res, filePath) => {
        if (filePath.includes('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        else if (filePath.includes('/images/responsive/')) res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=604800');
        else if (filePath.includes('/images/')) res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000');
      },
    }),
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    if (
      req.path === '/admin' ||
      req.path.startsWith('/admin/') ||
      req.path.startsWith('/q/') ||
      req.path.startsWith('/demo-login') ||
      req.path.startsWith('/demo-admin') ||
      req.path.startsWith('/demo-preview')
    ) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    return res.sendFile('index.html', { root: 'dist' });
  });
}

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error && typeof error === 'object' && 'type' in error && (error as { type?: string }).type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload is too large. Please shorten your message.' });
  }
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  if (error instanceof z.ZodError) {
    return res.status(400).json({ error: 'Invalid request.', fields: error.flatten().fieldErrors });
  }
  logServerError('unhandled_express_error', res.locals.requestId, error);
  return res.status(500).json({ error: 'A server error occurred.' });
});

const server = app.listen(port, () => {
  console.log(`Aurelia API listening on ${port}`);
  if (process.env.DISABLE_JOB_RUNNER !== 'true') startJobRunner(60_000);
});

function shutdown(signal: string) {
  console.log(`Received ${signal}; shutting down gracefully.`);
  stopJobRunner();
  stopDemoCleanup();
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
