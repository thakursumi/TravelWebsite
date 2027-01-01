import { AsyncLocalStorage } from 'node:async_hooks';
import type Database from 'better-sqlite3';

export interface DemoContext {
  sessionId: string;
  db: Database.Database;
}

export const demoStorage = new AsyncLocalStorage<DemoContext>();

export function getDemoContext(): DemoContext | undefined {
  return demoStorage.getStore();
}

export function isDemoContext(): boolean {
  return Boolean(demoStorage.getStore());
}
