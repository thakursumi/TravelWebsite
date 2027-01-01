import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { createOpaqueToken, getSessionExpiryIso, verifyPassword } from '../auth/crypto';
import { recordAudit } from '../database/audit';
import { db } from '../database/db';
import { requireAuth, SESSION_COOKIE_NAME } from '../middleware/auth';

const router = Router();

const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait before trying again.' },
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

function buildSessionCookie(token: string, maxAgeSeconds: number): string {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSiteEnv = (process.env.COOKIE_SAMESITE || 'lax').trim().toLowerCase();
  const sameSite = sameSiteEnv === 'none' && isProd ? 'None' : sameSiteEnv === 'strict' ? 'Strict' : 'Lax';
  const secure = isProd || sameSite === 'None' ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=${sameSite}; Path=/; Max-Age=${maxAgeSeconds}${secure}`;
}

router.post('/login', loginLimit, (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a valid email and password.' });
  }
  const user = db
    .prepare('SELECT id, email, full_name, password_hash, role, status FROM staff_users WHERE email = ?')
    .get(parsed.data.email) as
    | { id: number; email: string; full_name: string; password_hash: string; role: string; status: string }
    | undefined;

  if (!user || user.status !== 'active' || !verifyPassword(parsed.data.password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const { token, hash } = createOpaqueToken();
  const expiresAt = getSessionExpiryIso(12);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hash, user.id, expiresAt);

  res.setHeader('Set-Cookie', buildSessionCookie(token, 12 * 3600));
  recordAudit({ id: user.id, email: user.email }, 'auth.login', 'session', user.id, { role: user.role }, res.locals.requestId);

  return res.json({
    authenticated: true,
    expiresAt,
    user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role },
  });
});

router.post('/logout', requireAuth, (req, res) => {
  const sessionId = res.locals.sessionId;
  const user = res.locals.user!;
  if (sessionId) {
    db.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?').run(new Date().toISOString(), sessionId);
  }
  res.setHeader('Set-Cookie', buildSessionCookie('', 0));
  recordAudit({ id: user.id, email: user.email }, 'auth.logout', 'session', sessionId ?? null, {}, res.locals.requestId);
  return res.json({ loggedOut: true });
});

router.get('/me', requireAuth, (_req, res) => {
  const user = res.locals.user!;
  return res.json({ user });
});

export default router;
