# 03 — Data Migration Report

**Script:** `server/src/database/seed.ts` (CLI: `npm run db:seed`)  
**Source Modules Migrated:** `src/data/travel.ts`, `src/data/destinationExtras.ts`, `src/data/packageRoutes.ts`

## Verification Evidence (`audit/phase-09/results/phase-09-api-proof.json`)

Executed twice sequentially against an isolated temporary SQLite database:

| Table | Before Run 1 | After Run 1 | Before Run 2 | After Run 2 (Idempotent) |
| --- | --- | --- | --- | --- |
| `destinations` | `0` | **`18`** | `18` | **`18`** |
| `travel_packages` | `0` | **`18`** | `18` | **`18`** |
| `travel_categories` | `0` | **`8`** | `8` | **`8`** |
| `journal_articles` | `0` | **`6`** | `6` | **`6`** |
| `business_settings` | `0` | **`5`** | `5` | **`5`** |
| `media_assets` | `0` | **`18`** | `18` | **`18`** |

- Uses `INSERT OR IGNORE` inside a single SQLite transaction so existing edited records are never overwritten.
- `AUTO_SEED=true` env flag optionally runs `runIdempotentSeed()` at startup on empty databases (defaults to `false`).
- Zero visitor `localStorage` data is ever auto-migrated without user action.
