export interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'travel_consultant' | 'content_manager' | 'support_staff' | 'analyst';
  status?: string;
}

import { standaloneDemoFetch } from '../demo/standaloneDemoProvider';

const base = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
let apiPrefix = '';

export function setAdminApiPrefix(prefix: '' | 'demo/') {
  apiPrefix = prefix;
}

export function isDemoApiMode(): boolean {
  return apiPrefix === 'demo/';
}

export function adminApiUrl(path: string): string {
  return `${base}/api/${apiPrefix}${path.replace(/^\//, '')}`;
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  // Standalone Demo Mode: 100% browser-local isolated store, zero backend calls.
  // Production mode (apiPrefix === '') ALWAYS calls the real authenticated API.
  if (apiPrefix === 'demo/') {
    try {
      return await standaloneDemoFetch<T>(path, init);
    } catch (err) {
      throw new ApiError(err instanceof Error ? err.message : 'Demo action failed.', 400);
    }
  }

  const res = await fetch(adminApiUrl(path), {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = {};
  }
  if (!res.ok) {
    if (res.status === 404 && !base) {
      throw new ApiError('The Aurelia API server is not connected on this deployment.', 404);
    }
    const msg = typeof json.error === 'string' && json.error ? json.error : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return json as T;
}

export const ROLE_CAN = (role: AdminUser['role'], perm: string): boolean => {
  if (role === 'super_admin') return true;
  const map: Record<AdminUser['role'], string[]> = {
    super_admin: [],
    admin: [
      'destinations', 'packages', 'enquiries', 'customers', 'tasks', 'messages',
      'quotations', 'bookings', 'payments', 'refunds', 'revenue',
      'automations', 'integrations', 'analytics', 'journal', 'media', 'newsletter', 'settings', 'audit',
    ],
    travel_consultant: [
      'destinations', 'packages', 'enquiries', 'customers', 'tasks', 'messages',
      'quotations', 'bookings', 'payments', 'analytics', 'journal',
    ],
    content_manager: ['destinations', 'packages', 'journal', 'media'],
    support_staff: ['destinations', 'packages', 'enquiries', 'customers', 'tasks', 'messages', 'bookings'],
    analyst: ['destinations', 'packages', 'enquiries', 'analytics', 'revenue', 'newsletter', 'audit'],
  };
  return (map[role] || []).includes(perm);
};
