import 'dotenv/config';
import { hashPassword } from '../auth/crypto';
import { ROLES, type StaffRole } from '../auth/rbac';
import { recordAudit } from '../database/audit';
import { closeDatabase, db } from '../database/db';

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const fullName = (process.env.ADMIN_NAME || '').trim();
const password = process.env.ADMIN_PASSWORD || '';
const role = ((process.env.ADMIN_ROLE || 'super_admin').trim() as StaffRole);

if (!email || !email.includes('@')) {
  console.error('Error: ADMIN_EMAIL environment variable is required.');
  process.exit(1);
}
if (fullName.length < 2) {
  console.error('Error: ADMIN_NAME environment variable is required.');
  process.exit(1);
}
if (password.length < 12) {
  console.error('Error: ADMIN_PASSWORD must be at least 12 characters.');
  process.exit(1);
}
if (!ROLES.includes(role)) {
  console.error(`Error: ADMIN_ROLE must be one of: ${ROLES.join(', ')}`);
  process.exit(1);
}

const existing = db.prepare('SELECT id FROM staff_users WHERE email = ?').get(email) as { id: number } | undefined;
if (existing) {
  console.error(`Account already exists for ${email}; refusing to overwrite password automatically.`);
  process.exit(1);
}

const passwordHash = hashPassword(password);
const res = db
  .prepare('INSERT INTO staff_users (email, full_name, password_hash, role, status) VALUES (?, ?, ?, ?, ?)')
  .run(email, fullName, passwordHash, role, 'active');

recordAudit({ id: Number(res.lastInsertRowid), email }, 'staff.bootstrap_created', 'staff_user', Number(res.lastInsertRowid), { role });
console.log(JSON.stringify({ created: true, email, role }));
closeDatabase();
