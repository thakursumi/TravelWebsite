# 17 — Complete Automated Test Results

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys

---

## 1. Executed & Passed Suites

| Suite | Command / Artifact | Result |
| --- | --- | :---: |
| ESLint | `npm run lint` | **PASS** (`0` errors) |
| TypeScript (`tsc -b`) | `npm run typecheck` | **PASS** (`0` errors) |
| Vitest Unit & Service Tests | `npm run test` | **PASS** (`8` files, **`38 / 38`** tests, `1.01s`) |
| Asset Integrity | `npm run check:assets` | **PASS** (`26` referenced paths, `139` local files) |
| Vite Production Build | `npm run build` | **PASS** (`51` sitemap URLs + `robots.txt` + `dist/`) |
| Lockfile CI Sync | `npm ci --dry-run` (after `npm install --package-lock-only`) | **PASS** (resolved `picomatch` mismatch) |
| **Production Docker Build + Smoke** | `docker build` + `docker run` (`NODE_ENV=production`) | **PASS** (`health ok`, `18` dests, `admin noindex/no-store`, `docs 404`, user `node`) |
| Phase 15 Security, RBAC, SEO & E2E | [phase-15-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-15/results/phase-15-qa.json) | **PASS** (`66 / 66` assertions, `90 / 90` RBAC, `51 / 51` sitemap, `66 / 66` viewports) |

## 2. Dependency Scan & Skipped / Blocked / Failed Tests

| Category | Status | Details |
| --- | :---: | --- |
| `npm audit` | **`20` advisories** | `4` critical (dev-only), `3` high (`zod` runtime + `react-router` runtime + `js-yaml` dev), `13` moderate (`1` runtime `react-router-dom`, `12` dev). Zero forced breaking upgrades. |
| Live Vercel & Cloud Backend E2E | **Blocked** | No deploy access; live Vercel still serves stale `b687de1f` (`404` on `/plan-your-trip`, `/privacy`, `/admin`) |
| Live Razorpay Test Mode / Resend / Brevo / Meta | **Blocked** | External credentials, KYB, DNS `SPF`/`DKIM`/`DMARC`, and Meta approvals pending |
| Firefox & WebKit Playwright | **Blocked** | Local cache mismatch (`firefox-1572` vs `1555`, `webkit-2388` vs `2370`) |
| Lighthouse CLI / CrUX / Rich Results Test | **Blocked / Unexecuted** | CLIs absent & Phase 02–16 not deployed publicly yet |
| Failed tests remaining in executed suites | **`0`** | Initial Docker `npm ci` failure fixed at root cause (`package-lock.json` synced) |
