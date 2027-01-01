# 10 — Media Storage Configuration

- **Current runtime storage:** Static local project assets under `public/images/` (`38` files, referenced via `/images/...` paths).
- **Database registry:** `media_assets` table seeded with `18` destination entries (`storage_key`, `filename`, `mime_type`, `byte_size`, `alt_text`, `is_conceptual`, `uploaded_by`, `status`).
- **Admin metadata endpoint:** `POST /api/admin/media` (`media:write`) validates filename regex, `/images/` prefix (blocking `../`), MIME allowlist (`image/jpeg|png|webp|avif`), and `≤ 5 MB` metadata limit.
- **Production limitation:** No S3 / Cloudflare R2 / Cloudinary object-storage credentials are provisioned in this environment. Do NOT rely on ephemeral container disk for user-uploaded images in production; connect persistent object storage (signed upload URLs) before enabling direct binary file uploads in Phase 10/13.
