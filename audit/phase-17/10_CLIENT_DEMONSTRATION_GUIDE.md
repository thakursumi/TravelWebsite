# 10 — Client Demonstration Guide

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys

Share this quick walkthrough with prospective travel-business clients during live presentations (no production credentials ever required).

---

## 1. Entering the Demo
1. Open the Aurelia Journeys website and click **`Admin Demo`** in the header (or **`Explore Admin Demo`** in the mobile menu / footer), or open **`/demo-login`** directly.
2. Click **`Explore Super Admin Demo`**. You are immediately signed into your own private sandbox (`demo-admin@example.com`, fictional data only).

## 2. Suggested 5-Minute Client Walkthrough
1. **Guided Tour:** Click **`Guided Tour`** in the top bar for a concise 9-step interactive overview.
2. **Executive Dashboard:** Highlight live KPIs (`20` destinations, `40` packages, `100` fictional customers, `60` enquiries) and enquiries/destination charts.
3. **CMS → Live Preview Sync:** Open **Destinations** (or **Homepage CMS**), change a headline or publish a new destination, then click **`Preview Website`** (`/demo-preview`) to prove real-time isolated publishing.
4. **CRM & Pipeline:** Open **Leads & Pipeline**, switch to Kanban, update a lead status, assign a demo consultant, and add a follow-up task.
5. **Quotation → Approval → Simulated Payment:** Open **Quotations** to download a real **PDF proposal**. Then open **Simulate Flows**, accept an open quote to generate a booking, test a simulated payment **Failure** and **Success**, and download the simulated **Receipt PDF** under **Payments**.
6. **Reset & Exit:** Click **`Reset Demo` → `Confirm Reset`** to restore the fresh original dataset anytime, or **`Exit Demo`** to destroy your session and return to the public website.

## 3. Known Demo Limitations
- All emails (`@example.com`), phone numbers, bookings, and transactions are fictional synthetic records.
- Payment, Email, and WhatsApp integrations run strictly in `demo_simulated` mode (no real money charged, no live messages sent).
- Sessions expire automatically after **`4` hours** of lifetime (or immediately on **`Exit Demo`**) and run on a single-node SQLite session pool (`DEMO_MAX_SESSIONS = 40`).
- Live public URL (`/demo-login`) becomes active once Phases 02–17 are deployed to Vercel + backend host.
