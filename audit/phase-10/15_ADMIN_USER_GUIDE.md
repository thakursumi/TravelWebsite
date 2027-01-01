# 15 — Admin User Guide

**Phase:** 10 of 16  
**Audience:** Owners (`super_admin`), Managers (`admin`), Consultants, Content Editors, Support, Analysts

## 1. Initial Setup & Provisioning (One-Time CLI)

There are **no default passwords**. To create the first administrator account against your configured database (`DB_PATH`, default `server/data/aurelia.sqlite`):

```bash
# 1. Seed catalog data safely (idempotent — skips existing rows)
npm run db:seed

# 2. Provision the initial super_admin account (min 12-char passphrase)
ADMIN_EMAIL="owner@your-domain.com" \
ADMIN_NAME="Your Full Name" \
ADMIN_PASSWORD="replace-with-strong-12plus-char-passphrase" \
ADMIN_ROLE="super_admin" \
npm run admin:create

# 3. Run API + frontend locally
npm run dev
# Visit http://localhost:5174/admin
```

For production single-origin hosting (`dist/` + `/api/*`), run `npm run build` followed by `NODE_ENV=production npm start`. See [`.env.example`](file:///Users/sumitthakur/Documents/TravelWebsite/.env.example) for `PORT`, `DB_PATH`, `CORS_ORIGIN`, `TRUST_PROXY`, and `VITE_API_BASE`.

## 2. Everyday Workflows

### Managing Destinations (`/admin/destinations`)
- Use the search box or status dropdown (`Published` / `Draft` / `Archived`) to filter rows.
- Click **New destination** to create a `draft` entry (slug must be lowercase letters, numbers, and hyphens).
- Use **Edit** to update names, regions, seasons, durations, tagline, intro copy, or image paths.
- Click **Publish** to make a destination visible on `/api/destinations`, or **Archive** to soft-delete it (archival is blocked if active packages still reference it).

### Editing Packages & Building Itineraries (`/admin/packages`)
- Click **Edit / Itinerary** on any package row to open the slide-over editor.
- Update title, indicative INR price, summary, or status.
- Inside **Visual Itinerary Builder**: use **Add day**, **↑ / ↓** reorder, **Duplicate**, and **Remove** buttons. Day numbers (`1..N`) and trip duration (`durationDays` / `durationNights`) stay automatically synchronized.
- Click **Clone** on a table row to duplicate an existing package into a fresh `draft` copy.

### Working the Enquiry Pipeline (`/admin/enquiries`)
- Switch between **Table** and **Kanban board** views.
- Move leads across `new → reviewing → quoted → won → closed → archived` by dragging Kanban cards or choosing a stage from the card/row dropdown.
- Click **Details** / **Open** to review traveller requirements and save **Internal CRM notes** (never visible to customers).

### Customers, Journal, Media & Governance
- **Customers (`/admin/customers`):** View active CRM records and add new profiles manually.
- **Journal (`/admin/journal`):** Preview articles and toggle `Publish` / `Unpublish`.
- **Media Library (`/admin/media`):** Inspect registered local assets (cloud uploads pending Phase 13).
- **Newsletter (`/admin/newsletter`):** Review consented subscriber records and opt-in timestamps.
- **Settings (`/admin/settings`):** Edit allow-listed JSON configuration keys (`brand_name`, `sample_mode`, `default_currency`, `verified_social_links`, `contact_info`).
- **Staff & Roles (`/admin/staff`, `super_admin` only):** Provision staff accounts (`12+` char passphrase) and disable/enable access. The system prevents disabling the final active `super_admin`.
- **Audit Logs (`/admin/audit-logs`):** Review recent actions, actors, entities, and `request_id` correlation IDs.

## 3. Global Search & Sign-Out
- Use the topbar **Search console…** input (min 2 characters) to jump across modules permitted for your role.
- Click **Sign out** at the bottom of the left rail to revoke your server-side session token immediately.
