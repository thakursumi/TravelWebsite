# 13 — Media Upload & Document Access Security Report

**Phase:** 15 of 16 — Technical SEO, Security Hardening & System Remediation  
**Project:** Aurelia Journeys

---

## 1. Media Asset Architecture

- **Current Admin Endpoint:** `POST /api/admin/media` ([admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts)) registers **metadata records** in `media_assets` only (binary uploads to object storage such as S3/Cloudflare R2/Cloudinary are **pending external credentials** — no unvalidated `multipart/form-data` disk writer exists on the server!).
- **Authentication & RBAC:** Protected by `requireAuth` + `requirePermission('media:write')` (only `super_admin`, `admin`, `content_manager` permitted; `travel_consultant`, `support_staff`, `analyst` receive HTTP `403`).
- **Private Customer PDFs:** Quotation PDFs, booking confirmations, and payment receipts ([revenuePdf.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/revenuePdf.ts)) are rendered purely in memory as `Buffer`s (`Content-Type: application/pdf`, `Content-Disposition: attachment`) behind authenticated RBAC or expiring/revocable 256-bit `/api/portal/quotations/:token/pdf` routes — **never** stored in `public/` or web-accessible folders.

---

## 2. Phase 15 Hardening Applied

In [server/src/routes/admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts):

1. **Tightened `mediaMetaSchema.storageKey`:** Replaced loose `startsWith('/images/') && !includes('..')` with strict anchored allowlist regex:
   ```ts
   /^\/images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp|avif)$/i
   ```
   rejecting backslashes (`\`), URL-encoded traversal (`%2e`), double dots (`..`), `.svg`, `.html`, `.php`, `.js`, and executables.
2. **Added `safeImageUrl` validator** on destination `image`, package `heroImage` + `gallery`, and journal `image` fields — requires either root-relative `/...` (not `//`, no `..`, no `\`) or `https://...`, blocking `javascript:` and `data:` XSS payloads.
3. **MIME Allowlist:** Strictly `image/jpeg`, `image/png`, `image/webp`, `image/avif` (`image/svg+xml` and `text/html` rejected).
4. **Size Cap:** `byteSize` constrained to `1 .. 5,242,880` bytes (`5 MB`).
5. **No Arbitrary File Deletion / SSRF:** Zero `fs.unlink` or server-side remote image fetching endpoints exist.

---

## 3. Verified Negative Security Tests ([phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json))

| Probe | Expected | Actual | Result |
| --- | :---: | :---: | :---: |
| `POST /api/admin/media` with `mimeType: "image/svg+xml"` (all 6 roles) | `400` (authorized) / `403` (others) | `400` / `403` | **PASS** |
| `POST /api/admin/media` with `storageKey: "/images/../etc/passwd.jpg"` | `400` | `400` | **PASS** |
| `POST /api/admin/media` with `storageKey: "/images/test.html"` | `400` | `400` | **PASS** |
| `POST /api/admin/destinations` with `image: "javascript:alert(1)"` | `400` | `400` | **PASS** |

---

## 4. Future Binary Upload Requirements (Before Enabling File Uploads)

When adding real multipart uploads to Cloudflare R2 / S3 / Cloudinary:
1. Validate **magic bytes** server-side (not just `Content-Type` header or filename extension).
2. Re-encode images (`sharp` / CDN transform) to strip EXIF metadata and polyglot payloads, emitting WebP/AVIF.
3. Generate server-assigned UUID filenames (never trust user filename).
4. Store private customer documents in a **separate private bucket** accessed strictly via short-lived signed URLs.
5. Enforce upload rate limits and CDN `X-Content-Type-Options: nosniff` + `Content-Disposition: attachment` for non-image downloads.
