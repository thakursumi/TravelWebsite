# 07 — Demo Security Test Results

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys  
**Artifact:** [phase-17-qa.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/results/phase-17-qa.json) (`23 / 23` passed, `0` errors)

| Security Check | Expected | Actual | Result |
| --- | :---: | :---: | :---: |
| Production `/api/admin/overview` with `aurelia_demo_session` cookie | `401` | **`401`** | **PASS** |
| Production `/api/admin/destinations` with demo cookie | `401` | **`401`** | **PASS** |
| Production `/api/auth/me` with demo cookie | `401` | **`401`** | **PASS** |
| Production `/api/admin/overview` with `Authorization: Bearer <demoToken>` | `401` | **`401`** | **PASS** |
| Rogue `Origin: https://evil.example` on `POST /api/demo/admin/destinations` | `403` | **`403`** | **PASS** |
| Session A edits vs Session B preview vs Production API | `A=21, B=20, prod=404` | `A=21 B=20 prod=404` | **PASS** |
| Reset Session A isolates strictly to Session A | `A=20` | `count=20` | **PASS** |
| Production SQLite unchanged after full Demo E2E | `18` dest, `0` ops rows | Exact match | **PASS** |
| Sentinel live provider keys bypassed in Demo Mode | `demo_simulated` | Verified | **PASS** |
| `robots.txt` disallows `/demo-login`, `/demo-admin`, `/demo-preview` | All 3 disallowed | Present | **PASS** |
| `sitemap.xml` excludes all demo URLs | `0` matches | `ZERO_DEMO_URLS_IN_SITEMAP` | **PASS** |
| `X-Robots-Tag: noindex, nofollow` + `Cache-Control: no-store` on all demo routes | All 4 routes | Verified | **PASS** |
| `<meta name="robots" content="noindex, nofollow">` in React | Verified on `/demo-login` | `noindex, nofollow` | **PASS** |
| Media upload path regex & `safeImageUrl` inherited from Phase 15 | Active on demo router | Inherited via `createAdminRouter` | **PASS** |
| Demo session rate limit (`12 / 15m` / IP), `4h` TTL & `40`-session cap | Active | Configured in [demoSessions.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/demo/demoSessions.ts) | **PASS** |
| Existing `vitest` suite (auth, RBAC, CRM, revenue, filters, planner, PDF) | `38 / 38` | **`38 / 38`** | **PASS** |
