import { describe, expect, it } from 'vitest';
import { createOpaqueToken, hashPassword, sha256, verifyPassword } from './crypto';
import { hasPermission } from './rbac';

describe('server crypto and RBAC primitives', () => {
  it('hashes and verifies scrypt passwords safely with unique salts', () => {
    const h1 = hashPassword('Strong-Passphrase-2027!');
    const h2 = hashPassword('Strong-Passphrase-2027!');
    expect(h1).not.toBe(h2);
    expect(h1.startsWith('scrypt$')).toBe(true);
    expect(verifyPassword('Strong-Passphrase-2027!', h1)).toBe(true);
    expect(verifyPassword('Wrong-Passphrase!', h1)).toBe(false);
    expect(verifyPassword('anything', 'invalid-hash')).toBe(false);
  });

  it('creates opaque tokens whose hash matches sha256 deterministically', () => {
    const { token, hash } = createOpaqueToken();
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(hash).toBe(sha256(token));
    expect(hash).not.toBe(token);
  });

  it('enforces least-privilege RBAC matrix across all 6 roles', () => {
    expect(hasPermission('super_admin', 'staff:manage')).toBe(true);
    expect(hasPermission('admin', 'staff:manage')).toBe(false);
    expect(hasPermission('admin', 'packages:write')).toBe(true);
    expect(hasPermission('travel_consultant', 'enquiries:write')).toBe(true);
    expect(hasPermission('travel_consultant', 'destinations:write')).toBe(false);
    expect(hasPermission('travel_consultant', 'audit:read')).toBe(false);
    expect(hasPermission('content_manager', 'journal:write')).toBe(true);
    expect(hasPermission('content_manager', 'customers:read')).toBe(false);
    expect(hasPermission('support_staff', 'enquiries:read')).toBe(true);
    expect(hasPermission('support_staff', 'enquiries:write')).toBe(false);
    expect(hasPermission('analyst', 'audit:read')).toBe(true);
    expect(hasPermission('analyst', 'packages:write')).toBe(false);
    expect(hasPermission('unknown_role', 'destinations:read')).toBe(false);
  });
});
