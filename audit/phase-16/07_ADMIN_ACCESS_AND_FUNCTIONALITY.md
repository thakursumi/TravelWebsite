# 07 — Admin Access & Functionality

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

---

## 1. Admin URL & Bootstrap Procedure

- **Intended Production Admin URL:** `https://<production-domain>/admin` *(currently returns **`404`** on live Vercel because Phase 02–16 changes are not deployed yet).*
- **Local / Container Admin URL:** `http://127.0.0.1:3001/admin` (or Vite dev `http://localhost:5174/admin`).
- **Secure Initial Administrator Provisioning (Zero Default Passwords):**
  ```bash
  ADMIN_EMAIL="owner@your-domain.com" \
  ADMIN_NAME="Primary Administrator" \
  ADMIN_PASSWORD="<12+-char-strong-passphrase>" \
  ADMIN_ROLE="super_admin" \
  npm run admin:create
  ```
  Refuses to overwrite existing email accounts ([create-admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/scripts/create-admin.ts)); stores `scrypt` salted hash and logs `staff.bootstrap_created` in `audit_logs`.

---

## 2. Verified Functional Modules (`19` Working Views + `2` Documented Omissions)

| Area | Modules Verified | Status |
| --- | --- | :---: |
| Overview & Ops | Executive Dashboard (`3×2` real KPIs), Notifications bell, Role-aware global search, Audit Logs | **Verified (local/isolated)** |
| Catalog CMS | Destinations CRUD + draft/publish/archive, Packages CRUD + Visual Itinerary Builder + Duplicate, Journal create/status, Media metadata library (`44` seeded) | **Verified (local/isolated)** |
| CRM & Comms | Enquiries Table/Kanban (`13` statuses), Lead timeline, Customer consent directory, Tasks + overdue scanner, Assignment rules, Unified Email/WhatsApp inbox, `9` XSS-escaped templates, Automation workflows (`6`) & retry job queue | **Verified (`DRY_RUN` for providers)** |
| Revenue & Payments | Quotation Builder (integer minor-unit math, versions, PDF, `/q/:token` links), Bookings (supplier-confirmation guard, PDF), Payments & offline ack (receipt PDF), Refunds (RBAC `403`, balance limit `409`), Per-currency Revenue Analytics | **Verified (`DRY_RUN` for Razorpay)** |
| Governance | Newsletter subscribers, Staff & `6`-role RBAC (`33` permissions, last `super_admin` `409`), Business Settings (`5` allowlisted keys) | **Verified (`90/90` RBAC)** |
| Not Built Separately | Standalone Homepage CMS / Experiences / Accommodations / Rich-Text Journal / SEO override editors; DSAR erasure UI; self-service password reset; TOTP MFA | **Documented omission** |

---

## 3. Protection Verification

- `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`, and `<meta name="robots" content="noindex, nofollow">` verified on `/admin`.
- `csrfOriginGuard`, `HttpOnly; SameSite=Lax; Secure` cookies (opt-in `COOKIE_SAMESITE=none`), login rate limit (`10/15m` → `429`), immediate session revocation on disable/logout.
