import type { NextFunction, Request, Response } from 'express';
import { sha256 } from '../auth/crypto';
import { hasPermission, type Permission, type StaffRole } from '../auth/rbac';
import { prodDb } from '../database/db';

export const SESSION_COOKIE_NAME = 'aurelia_session';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: StaffRole;
  status: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      requestId?: string;
      user?: AuthUser;
      sessionId?: number;
    }
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  return cookieHeader.split(';').reduce<Record<string, string>>((acc, part) => {
    const idx = part.indexOf('=');
    if (idx <= 0) return acc;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      acc[key] = decodeURIComponent(rawVal);
    } catch {
      acc[key] = rawVal;
    }
    return acc;
  }, {});
}

export function extractSessionToken(req: Request): string | null {
  const auth = req.get('authorization');
  if (auth && auth.startsWith('Bearer ')) {
    const bearer = auth.slice(7).trim();
    if (bearer.length >= 16) return bearer;
  }
  const cookies = parseCookies(req.get('cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  return token && token.length >= 16 ? token : null;
}

// Strictly bound to prodDb — demo session cookies/tokens can never pass production auth.
const findSession = prodDb.prepare(`
  SELECT
    s.id AS session_id,
    s.expires_at,
    s.revoked_at,
    u.id AS user_id,
    u.email,
    u.full_name,
    u.role,
    u.status
  FROM sessions s
  JOIN staff_users u ON u.id = s.user_id
  WHERE s.token_hash = ?
`);

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractSessionToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const row = findSession.get(sha256(token)) as
    | {
        session_id: number;
        expires_at: string;
        revoked_at: string | null;
        user_id: number;
        email: string;
        full_name: string;
        role: StaffRole;
        status: string;
      }
    | undefined;

  if (!row || row.revoked_at || row.status !== 'active' || Date.parse(row.expires_at) <= Date.now()) {
    return res.status(401).json({ error: 'Session is invalid or expired.' });
  }

  res.locals.sessionId = row.session_id;
  res.locals.user = {
    id: row.user_id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    status: row.status,
  };
  return next();
}

export function requirePermission(permission: Permission) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user;
    if (!user) return res.status(401).json({ error: 'Authentication required.' });
    if (!hasPermission(user.role, permission)) {
      return res.status(403).json({ error: 'You do not have permission for this action.' });
    }
    return next();
  };
}
