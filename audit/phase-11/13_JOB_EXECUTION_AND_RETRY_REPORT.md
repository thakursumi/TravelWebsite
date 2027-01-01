# 13 — Job Execution & Retry Report

**Phase:** 11 of 16  
**Processor:** [jobRunner.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/jobRunner.ts)  
**Table:** `background_jobs` (`id`, `workflow_key`, `job_type`, `payload_json`, `dedupe_key UNIQUE`, `status`, `attempts`, `max_attempts`, `next_run_at`, `last_error`, `created_at`, `updated_at`)  
**API:** `GET /api/admin/jobs`, `POST /api/admin/jobs/run`, `POST /api/admin/jobs/:id/retry`, `POST /api/admin/jobs/:id/cancel`

## 1. Reliability & Persistence Design

No critical workflow relies exclusively on in-memory `setTimeout`:

1. **Deduplication:** `enqueueJob()` uses `INSERT OR IGNORE` with unique `dedupe_key` (e.g., `ack:<enquiryRef>`) so repeated triggers never queue duplicate acknowledgements.
2. **Atomic job claim:** `UPDATE background_jobs SET status = 'running', attempts = attempts + 1 ... WHERE id = ? AND status = 'pending'` guards against overlapping ticks.
3. **Restart recovery:** Every `runDueJobs()` cycle reclaims any job left in `status = 'running'` longer than `5` minutes back to `pending`.
4. **Honest terminal outcomes:** `skipped_unconfigured` and `suppressed` return cleanly as `completed` jobs (with honest `messages.status` & `lead_activities` summary) — they do **not** burn retry loops unnecessarily.
5. **Exponential backoff on genuine failures:** `Math.min(6 * 3600, Math.pow(2, nextAttempt) * 30)` seconds (`60s`, `120s`, `240s`, … capped at `6h`).
6. **Permanent failure escalation:** When `attempts >= max_attempts`, job transitions to `failed`, stores `last_error`, and notifies all active admins (`communication_failed`).
7. **Operator controls:** `Automation → Jobs` exposes manual **Run due jobs**, **Retry** (resets `attempts = 0` on `failed`/`cancelled`), and **Cancel** (`pending` jobs).
8. **Graceful shutdown:** Background interval (`60,000ms`) calls `.unref()` and clears cleanly on `SIGTERM`/`SIGINT` via `stopJobRunner()` in [index.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/index.ts#L225-L234).

## 2. Verified Evidence

- `phase-11-qa.json`: `jobQueueExecuted: true` (processed `2` queued Workflow A acknowledgement jobs, `completed: 2`, `failed: 0`), plus `overdueTaskNotificationFired: true` on the second tick!
