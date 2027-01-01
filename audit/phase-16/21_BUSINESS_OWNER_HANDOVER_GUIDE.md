# 21 — Business Owner Handover Guide

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

Welcome to **Aurelia Journeys**. This plain-language guide explains how to run the platform day to day once your hosting and provider accounts are connected. *(Zero passwords or secret tokens appear in this guide.)*

---

## 1. Key URLs (After Deployment)
- **Public Website:** `https://travel-website-roan-seven.vercel.app/` *(or your custom domain once connected)*
- **Admin Console:** `https://<your-domain>/admin` *(private, hidden from Google)*
- **Customer Quotation Portal:** Generated automatically per quote as `/q/<unique-link>` *(private, expiring, revocable)*

---

## 2. First-Time Setup (One-Time with Technical Lead)
1. Deploy backend container (`Railway` or `Render`) with a persistent disk at `/data` and seed initial catalog **once** (`npm run db:seed`).
2. Create your primary administrator account using `npm run admin:create` with a strong unique 12+ character passphrase. Store it in a password manager.
3. Deploy the frontend on `Vercel` connected to your backend URL.
4. Connect **Business Settings** (`/admin/settings`) — replace demo notices with your real brand name, verified email, phone, address, GST/tax details, and real Instagram/Pinterest URLs.

---

## 3. Daily Operations Cheat Sheet
- **Managing Destinations & Packages:** Open `/admin/destinations` or `/admin/packages`. Save as **Draft** while editing (stays invisible publicly). Click **Publish** when ready. In Packages, keep itinerary days matching trip duration — use **Duplicate** to build seasonal variations quickly.
- **Publishing Journal Stories:** Open `/admin/journal` → create draft → publish when reviewed.
- **Handling Customer Enquiries & CRM:** Open `/admin/enquiries` (switch between Table and Kanban pipeline). New website/trip-planner requests auto-assign to available consultants and create notifications + follow-up tasks (`/admin/tasks`). Record notes, move stages, and check the **Inbox** (`/admin/inbox`) for Email/WhatsApp threads *(once providers are connected)*.
- **Creating Quotations & Bookings:** Open `/admin/quotations` → build line items (money calculates securely on the server) → download **PDF** → click **Publish** to generate a private `/q/...` link for the client. Once the client accepts the current version, a booking appears in `/admin/bookings` (`awaiting_payment`).
- **Payments & Supplier Confirmations:** Once payment is verified via Razorpay *(or manually logged bank transfer acknowledgement)*, the booking moves to `supplier_confirmation_pending`. **Only** mark a booking **Confirmed** after your hotels/suppliers actually confirm availability! Only `Admin` / `Super Admin` can issue refunds (`/admin/refunds`).
- **Managing Staff:** Under `/admin/staff`, assign least-privilege roles (`travel_consultant`, `content_manager`, `support_staff`, `analyst`, `admin`). Immediately set departing staff to **Disabled** — their active sessions log out instantly.
- **Checking System Health & Audit Trail:** Use `/admin/audit-logs` to review who changed prices, statuses, staff roles, or settings. Review `/admin/automations` for failed background jobs.
