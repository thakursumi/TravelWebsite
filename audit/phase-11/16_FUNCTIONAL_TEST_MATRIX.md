# 16 — Functional Test Matrix

**Phase:** 11 of 16  
**Automated E2E Proof:** [phase-11-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/results/phase-11-qa.json)  
**Unit Test Suite:** [crm.test.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/services/crm.test.ts) + 6 existing suites

## 1. Build, Lint, Typecheck & Unit Tests

| Command | Result | Details |
| --- | :---: | --- |
| `npm run lint` | **PASS** | `0` errors, `0` warnings |
| `npm run typecheck` | **PASS** | `tsc -b --pretty false`, `0` errors |
| `npm run test` | **PASS** | `7` test files, **`33 / 33` tests** (`762ms`, incl. 6 new Phase 11 tests covering XSS escaping, legacy statuses, E.164, Meta HMAC, Svix replay window, RBAC) |
| `npm run build` | **PASS** | `vite v5.4.21` built in `3.04s`; `AdminApp-RNeIIx77.js` `93.52 kB` (`19.32 kB` gz), `AdminApp-CY3QwDD2.css` `11.68 kB` (`2.91 kB` gz); public bundles untouched |

## 2. E2E Checks (`22 / 22` Passing, Isolated Temp SQLite + `TEST_DRY_RUN=true`)

| Area | Check Key | Result |
| --- | --- | :---: |
| Unified Lead Intake | `enquirySaved`, `idempotencyDeduplicated`, `secondLeadCreated` | **PASS** |
| Auto-Assignment | `autoAssigned` | **PASS** |
| Consent Separation | `marketingConsentNotInferred`, `whatsappOptInFromPref`, `noWaOptInWhenEmailChosen` | **PASS** |
| Opt-out & Suppression | `waConsentEnforced`, `stopKeywordOptOutEnforced` | **PASS** |
| Job Queue & Dry-Run Providers | `jobQueueExecuted`, `waDryRunSent` | **PASS** |
| Safety Lock | `workflowELocked` (`409` blocking Workflow E before Quotations module) | **PASS** |
| Webhooks & Replay Protection | `waWebhookChallengePass`, `invalidWebhookRejected` (`401`), `validMetaStatusWebhook` (`processed:1, duplicates:1`), `inboundWaCaptured`, `resendWebhookDelivered` | **PASS** |
| Tasks & Notifications | `overdueTaskNotificationFired`, `notificationsPersisted` | **PASS** |
| Security & Analytics | `noSecretsLeaked`, `analyticsReal`, `utcResponseTimeAccurate` (`0m`) | **PASS** |

*Expected negative HTTP responses:* `409` on enabling locked Workflow E; `401` on invalid Meta webhook signature. `pageErrors: []`.

## 3. Responsive Sweep & Screenshot Matrix (`8 / 8` Viewports, `0` Overflows)

`360`, `390`, `768`, `1024`, `1280`, `1440`, `1920`, `2560px` — **`overflowX: false`** on every width.

| Screenshot | Verified Observation |
| --- | --- |
| [crm-pipeline-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-pipeline-1440.png) | 13-stage dropdowns, filters, priority pills, assignees, bell badge `4`. |
| [crm-lead-workspace-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-lead-workspace-1440.png) | Recaptured post-fix: side-by-side task title + `Pending` badge, consent, notes, email sender. |
| [crm-kanban-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-kanban-1440.png) | 13-stage horizontally scrollable Kanban board (`NEW: 1`, `QUALIFIED: 1`). |
| [crm-tasks-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-tasks-1440.png) | Red overdue timestamp highlight, `HIGH` pill, `Done` / `Cancel` buttons. |
| [crm-inbox-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-inbox-1440.png) | 3-panel inbox w/ genuine webhook inbound WA + outbound WA/email `Delivered` + lead context. |
| [crm-automation-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-automation-1440.png) | Recaptured post-fix: flush-top sandboxed HTML preview of branded Aurelia email. |
| [crm-analytics-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-analytics-1440.png) | Recaptured post-fix: `AVG FIRST RESPONSE: 0m`, 4 charts + `Message delivery outcomes`. |
| [crm-mobile-390.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-11/screenshots/crm-mobile-390.png) | Recaptured post-fix: square `38×38` menu button, single-line ref ID, `0` overflow. |
