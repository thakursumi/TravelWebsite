# 08 — Demo Functional & Responsive Test Matrix

**Phase:** Bonus Phase 17 — Public Super Admin Demo & Client Presentation Experience  
**Project:** Aurelia Journeys

## 1. Automated Browser & API Functional Checks (`23 / 23` PASS)

| Flow | Verified Behaviour | Result |
| --- | --- | :---: |
| Public Header → `/demo-login` | Desktop `"Admin Demo"` link opens `/demo-login` (`noindex, nofollow`) | **PASS** |
| One-Click Demo Launch | Clicking `"Explore Super Admin Demo"` creates isolated session & opens `/demo-admin` with visible Demo Bar | **PASS** |
| Dataset Integrity | `20` dest, `40` pkg, `100` cust, `60` enq, `35` quotes, `25` bookings, `10` journal, `28` media, `8` exp, `12` acc, `9` SEO, `25` tasks | **PASS** |
| Guided Tour | `Guided Tour` → opens step 1 → `Next` navigates to `/demo-admin/destinations` → `Exit Tour` closes | **PASS** |
| Page Refresh Persistence | Reloading `/demo-admin` preserves active session & data | **PASS** |
| Quotation & Receipt PDFs | Genuine `%PDF-1.4` generated from isolated `sessionDb` via `adminApiUrl()` | **PASS** |
| Approval & Payment Simulators | Quotation accept creates `BK-DEMO-...`; payment success/failure recorded as `demo_simulated` | **PASS** |
| CMS → Preview Isolation | Session A destination + headline appear in Session A `/demo-preview`; Session B & Prod unaffected | **PASS** |
| Reset Demo Confirmation Modal | `Reset Demo` → `Confirm Reset` restores original `20` destinations & shows confirmation notice | **PASS** |
| Exit Demo | Calls logout, deletes session DB files, returns to `/` | **PASS** |

## 2. 7-Viewport Responsive Matrix (`21 / 21` Checks — `0` Overflows!)

Tested in Chromium across **`360px`, `390px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`** on `/demo-login`, `/demo-admin`, and `/demo-preview` — **`0` horizontal overflows `> 1px`**!

## 3. Verified Visual Screenshots (`audit/phase-17/screenshots/`)
- [p17-demo-login-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/screenshots/p17-demo-login-1440.png)
- [p17-demo-dashboard-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/screenshots/p17-demo-dashboard-1440.png)
- [p17-demo-simulator-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/screenshots/p17-demo-simulator-1440.png)
- [p17-demo-preview-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/screenshots/p17-demo-preview-1440.png)
- [p17-demo-dashboard-390.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-17/screenshots/p17-demo-dashboard-390.png)

*(Post-audit visual catch: replaced `.adm-btn.is-ghost` inside dark `.demo-bar` with dedicated `.demo-bar-btn` translucent/gold styles so `Guided Tour`, `Reset Demo`, `Exit Demo`, and `Public Site` maintain crisp WCAG AA contrast.)*
