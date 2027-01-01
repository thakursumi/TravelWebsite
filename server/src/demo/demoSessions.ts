import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import Database from 'better-sqlite3';
import { createOpaqueToken, sha256 } from '../auth/crypto';
import { buildDemoTemplateDb } from './demoSeed';

export const DEMO_COOKIE_NAME = 'aurelia_demo_session';
const DEMO_DIR = resolve(process.env.DEMO_DATA_DIR || '/tmp/aurelia-demo-sessions');
const TEMPLATE_PATH = resolve(DEMO_DIR, '_template.sqlite');
const MAX_SESSIONS = Math.max(5, Number(process.env.DEMO_MAX_SESSIONS || 40));
const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

interface SessionRecord {
  sessionId: string;
  tokenHash: string;
  dbPath: string;
  db: Database.Database;
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
}

const sessionsByHash = new Map<string, SessionRecord>();
let templateReady = false;
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

function ensureTemplate() {
  mkdirSync(DEMO_DIR, { recursive: true });
  if (!templateReady || !existsSync(TEMPLATE_PATH)) {
    buildDemoTemplateDb(TEMPLATE_PATH);
    templateReady = true;
  }
}

function removeDbFiles(dbPath: string) {
  for (const s of ['', '-wal', '-shm']) {
    const p = `${dbPath}${s}`;
    try {
      if (existsSync(p)) rmSync(p, { force: true });
    } catch {
      // Ignore cleanup race
    }
  }
}

function destroySessionRecord(rec: SessionRecord) {
  sessionsByHash.delete(rec.tokenHash);
  try {
    rec.db.close();
  } catch {
    // Already closed
  }
  removeDbFiles(rec.dbPath);
}

export function pruneExpiredDemoSessions() {
  const now = Date.now();
  for (const rec of [...sessionsByHash.values()]) {
    if (rec.expiresAt <= now) destroySessionRecord(rec);
  }
  // Evict oldest inactive sessions if capacity reached
  while (sessionsByHash.size >= MAX_SESSIONS) {
    const oldest = [...sessionsByHash.values()].sort((a, b) => a.lastActiveAt - b.lastActiveAt)[0];
    if (!oldest) break;
    destroySessionRecord(oldest);
  }
}

export function startDemoCleanup() {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(pruneExpiredDemoSessions, 10 * 60 * 1000);
  cleanupTimer.unref();
}

export function stopDemoCleanup() {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
  for (const rec of [...sessionsByHash.values()]) destroySessionRecord(rec);
}

export function getActiveDemoSessionCount() {
  return sessionsByHash.size;
}

export function createDemoSession(): { token: string; sessionId: string; expiresAt: string } {
  ensureTemplate();
  pruneExpiredDemoSessions();
  const { token, hash } = createOpaqueToken();
  const sessionId = `ds_${hash.slice(0, 16)}`;
  const dbPath = resolve(DEMO_DIR, `${sessionId}.sqlite`);
  removeDbFiles(dbPath);
  copyFileSync(TEMPLATE_PATH, dbPath);

  const sessionDb = new Database(dbPath);
  sessionDb.pragma('journal_mode = WAL');
  sessionDb.pragma('foreign_keys = ON');

  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  sessionsByHash.set(hash, {
    sessionId,
    tokenHash: hash,
    dbPath,
    db: sessionDb,
    createdAt: now,
    lastActiveAt: now,
    expiresAt,
  });

  return { token, sessionId, expiresAt: new Date(expiresAt).toISOString() };
}

export function resolveDemoSession(rawToken: string | undefined): SessionRecord | null {
  if (!rawToken || rawToken.length < 24) return null;
  const hash = sha256(rawToken);
  const rec = sessionsByHash.get(hash);
  if (!rec) return null;
  if (rec.expiresAt <= Date.now()) {
    destroySessionRecord(rec);
    return null;
  }
  rec.lastActiveAt = Date.now();
  return rec;
}

export function resetDemoSession(rawToken: string | undefined): { ok: boolean; sessionId?: string } {
  const rec = resolveDemoSession(rawToken);
  if (!rec) return { ok: false };
  ensureTemplate();
  try {
    rec.db.close();
  } catch {
    // Ignore
  }
  removeDbFiles(rec.dbPath);
  copyFileSync(TEMPLATE_PATH, rec.dbPath);
  const freshDb = new Database(rec.dbPath);
  freshDb.pragma('journal_mode = WAL');
  freshDb.pragma('foreign_keys = ON');
  rec.db = freshDb;
  rec.lastActiveAt = Date.now();
  rec.expiresAt = Date.now() + SESSION_TTL_MS;
  return { ok: true, sessionId: rec.sessionId };
}

export function destroyDemoSessionByToken(rawToken: string | undefined) {
  if (!rawToken) return;
  const rec = sessionsByHash.get(sha256(rawToken));
  if (rec) destroySessionRecord(rec);
}
