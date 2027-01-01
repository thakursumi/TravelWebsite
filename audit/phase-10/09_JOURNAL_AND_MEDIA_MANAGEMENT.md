# 09 — Journal & Media Management Report

**Phase:** 10 of 16  
**Components:** `JournalView` & `MediaView` in [AdminOpsModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminOpsModules.tsx#L248-L308)  
**Endpoints:** `/api/admin/journal*` & `/api/admin/media` in [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts#L529-L595)

## 1. Journal CMS (`JournalView`)

| Feature | Status | Details |
| --- | --- | --- |
| List articles | **Live** | Displays all `6` seeded articles (`Title`, `Category`, `Read time`, `Status`). |
| Preview link | **Live** | External `View` link to `/journal/:slug`. |
| Publish / Unpublish | **Live** | `PATCH /api/admin/journal/:slug/status` (`draft`, `published`, `archived`), audited as `journal.status_updated`. |
| Create article API | **Live (API only)** | `POST /api/admin/journal` validates slug regex, `title`, `category`, `image`, `readingTime` (`1..60`), `excerpt`, `paragraphs[]`, `tips[]`, and duplicate-slug `409`. |
| Full article rich-text / block editor UI | **Pending** | Not yet wired in `JournalView`; operators currently toggle publish status from the table. |

RBAC: `journal:read` to view; `journal:write` (`super_admin`, `admin`, `content_manager`) to create or toggle status.

## 2. Media Library (`MediaView`)

- **Asset catalog grid:** Renders all active rows (`18` seeded local assets verified via `db:seed`) from `media_assets` with thumbnail preview (`loading="lazy"`), filename, MIME type, and `Conceptual` badge when `is_conceptual = 1`.
- **Metadata registration API (`POST /api/admin/media`):** Strictly validated via `mediaMetaSchema`:
  - `storageKey` must start with `/images/` and reject path traversal (`..`).
  - `filename` must match `^[a-zA-Z0-9._-]+$`.
  - `mimeType` allow-list: `image/jpeg`, `image/png`, `image/webp`, `image/avif`.
  - `byteSize` capped at `5 MB` (`5 * 1024 * 1024`).
  - Duplicate `storage_key` returns `409 Conflict`.
- **Direct binary file uploads (Honest Limitation):** `MediaView` explicitly states: *"Direct binary uploads require persistent S3 / Cloudflare R2 / Cloudinary storage (scheduled Phase 13). Showing registered local assets."* No fake upload progress bar or local-filesystem ephemeral upload stub is exposed.

## 3. Newsletter Visibility (`NewsletterView`)

Alongside content ops, [AdminOpsModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminOpsModules.tsx#L310-L324) exposes a read-only `NewsletterView` (`GET /api/admin/newsletter`, gated by `newsletter:read`) displaying subscriber email, status, and recorded consent timestamp (`consent_at`). CSV export and double opt-in confirmation emails belong to future phases.
