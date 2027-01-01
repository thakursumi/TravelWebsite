# 11 — Environment Configuration Guide

Template updated in [.env.example](file:///Users/sumitthakur/Documents/TravelWebsite/.env.example) (no secret values committed):

| Variable | Purpose | Default / Example |
| --- | --- | --- |
| `PORT` | Express API port | `3001` |
| `NODE_ENV` | Runtime mode | `development` / `production` |
| `DB_PATH` | Writable SQLite WAL file path | `server/data/aurelia.sqlite` |
| `CORS_ORIGIN` | Exact comma-separated allowed frontend origins | `http://localhost:5174` |
| `TRUST_PROXY` | Proxy hop count behind CDN/Nginx/Render | `1` (prod behind proxy) |
| `SITE_URL` | Canonical origin for `generate-sitemap.ts` | `https://travel-website-roan-seven.vercel.app` |
| `VITE_API_BASE` | Public backend origin for static frontend builds | empty (same origin) or `https://api.example.com` |
| `AUTO_SEED` | Optional non-destructive startup seed | `false` (`true` for fresh empty DB) |
| `ADMIN_EMAIL` / `ADMIN_NAME` / `ADMIN_PASSWORD` / `ADMIN_ROLE` | One-time CLI bootstrap (`npm run admin:create`) | Never hardcoded; `password >= 12 chars` |

## Setup Commands
```bash
npm run db:seed
ADMIN_EMAIL=admin@example.com ADMIN_NAME="Admin" ADMIN_PASSWORD="your-strong-passphrase" npm run admin:create
npm run start
```
