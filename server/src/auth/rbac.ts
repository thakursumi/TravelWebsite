export const ROLES = [
  'super_admin',
  'admin',
  'travel_consultant',
  'content_manager',
  'support_staff',
  'analyst',
] as const;

export type StaffRole = (typeof ROLES)[number];

export type Permission =
  | 'destinations:read'
  | 'destinations:write'
  | 'packages:read'
  | 'packages:write'
  | 'enquiries:read'
  | 'enquiries:write'
  | 'customers:read'
  | 'customers:write'
  | 'tasks:read'
  | 'tasks:write'
  | 'messages:read'
  | 'messages:send'
  | 'quotations:read'
  | 'quotations:write'
  | 'bookings:read'
  | 'bookings:write'
  | 'payments:read'
  | 'payments:record_offline'
  | 'refunds:manage'
  | 'revenue:read'
  | 'automations:manage'
  | 'integrations:read'
  | 'integrations:manage'
  | 'analytics:read'
  | 'journal:read'
  | 'journal:write'
  | 'media:read'
  | 'media:write'
  | 'newsletter:read'
  | 'settings:read'
  | 'settings:write'
  | 'staff:manage'
  | 'audit:read';

const ALL_PERMISSIONS: Permission[] = [
  'destinations:read',
  'destinations:write',
  'packages:read',
  'packages:write',
  'enquiries:read',
  'enquiries:write',
  'customers:read',
  'customers:write',
  'tasks:read',
  'tasks:write',
  'messages:read',
  'messages:send',
  'quotations:read',
  'quotations:write',
  'bookings:read',
  'bookings:write',
  'payments:read',
  'payments:record_offline',
  'refunds:manage',
  'revenue:read',
  'automations:manage',
  'integrations:read',
  'integrations:manage',
  'analytics:read',
  'journal:read',
  'journal:write',
  'media:read',
  'media:write',
  'newsletter:read',
  'settings:read',
  'settings:write',
  'staff:manage',
  'audit:read',
];

export const ROLE_PERMISSIONS: Record<StaffRole, ReadonlySet<Permission>> = {
  super_admin: new Set(ALL_PERMISSIONS),
  admin: new Set(ALL_PERMISSIONS.filter((p) => p !== 'staff:manage')),
  travel_consultant: new Set<Permission>([
    'destinations:read',
    'packages:read',
    'enquiries:read',
    'enquiries:write',
    'customers:read',
    'customers:write',
    'tasks:read',
    'tasks:write',
    'messages:read',
    'messages:send',
    'quotations:read',
    'quotations:write',
    'bookings:read',
    'bookings:write',
    'payments:read',
    'analytics:read',
    'journal:read',
  ]),
  content_manager: new Set<Permission>([
    'destinations:read',
    'destinations:write',
    'packages:read',
    'packages:write',
    'journal:read',
    'journal:write',
    'media:read',
    'media:write',
  ]),
  support_staff: new Set<Permission>([
    'destinations:read',
    'packages:read',
    'enquiries:read',
    'customers:read',
    'tasks:read',
    'messages:read',
    'bookings:read',
  ]),
  analyst: new Set<Permission>([
    'destinations:read',
    'packages:read',
    'enquiries:read',
    'analytics:read',
    'revenue:read',
    'newsletter:read',
    'audit:read',
  ]),
};

export function hasPermission(role: string, permission: Permission): boolean {
  const perms = ROLE_PERMISSIONS[role as StaffRole];
  return perms ? perms.has(permission) : false;
}
