# 04 — Functional Test Matrix

**Test Environments:**
1. **Live Vercel (`https://travel-website-roan-seven.vercel.app/`):** Browser subagent audit (non-destructive; no real enquiries submitted).
2. **Local Production Build (`dist/` + Express API on `127.0.0.1:3098`, isolated temp SQLite):** Playwright automated matrix ([functional-audit.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/results/functional-audit.json)).
3. **Isolated Express API (`127.0.0.1:3099`, temp SQLite):** Direct HTTP validation/security tests.

---

## 1. Navigation, Routing & Direct URL Matrix

| ID | Scenario | Env | Expected | Actual | Result |
| --- | --- | --- | --- | --- | --- |
| `FT-01` | Direct load `/` | Live Vercel | `200` + app | `200` + app | **PASS** |
| `FT-02` | Direct load `/plan-your-trip` | Live Vercel | `200` + planner | **`404: NOT_FOUND`** (+ `favicon.ico 404`) | **FAIL (P0)** |
| `FT-03` | Direct load `/privacy` | Live Vercel | `200` + privacy | **`404: NOT_FOUND`** | **FAIL (P0)** |
| `FT-04` | Footer `"Privacy note"` click (in-app) | Live Vercel | SPA route `/privacy` | Full reload -> **`404: NOT_FOUND`** | **FAIL (P0)** |
| `FT-05` | Direct load `/destinations`, `/packages`, `/experiences`, `/about`, `/journal`, `/contact` | Live Vercel | `200` + page | **`404: NOT_FOUND`** on all 6 | **FAIL (P0)** |
| `FT-06` | Direct load `/does-not-exist-404-test` | Live Vercel | Branded 404 page | Generic Vercel `404: NOT_FOUND` | **FAIL (P1)** |
| `FT-07` | SPA fallback `/plan-your-trip`, `/not-a-real-page` | Local Express prod | `200` + `#root` / branded 404 | `200` + `#root` / `"This page took the scenic way."` | **PASS** |
| `FT-08` | Mobile navigation drawer open/close/scroll lock | Live + Local | Opens, locks scroll, closes on `ESC` | Works cleanly at `768px` & `375px` | **PASS** |

---

## 2. Search, Filtering, Sorting & URL Sync Matrix

| ID | Scenario | Env | Expected | Actual | Result |
| --- | --- | --- | --- | --- | --- |
| `FT-09` | Homepage search (`Bali, Indonesia`) -> `Find my journey` | Live + Local | Canonical `?destination=bali` + dropdown shows `Bali` + 1 card + singular count | URL `?destination=Bali`, dropdown stuck on `"All destinations"`, `"1 thoughtfully planned journeys"` | **FAIL (P1)** |
| `FT-10` | Package manual filter `Bali` | Live | `?destination=bali` + dropdown `Bali` | URL `?destination=bali`, dropdown `Bali`, `"1 thoughtfully planned journeys"` | **PARTIAL** |
| `FT-11` | Filter reset on `/packages` | Local | Clears query, shows all `18` | URL `/packages`, `18` cards | **PASS** |
| `FT-12` | Filter `/packages?destination=italy` | Local | Amalfi package(s) only | Returns `["Amalfi by the Sea", "Santorini, White & Blue"]` | **FAIL (P1)** |
| `FT-13` | Combined filter (Bali + May + Honeymoon + 100k-200k) | Code + smoke spec | Returns `1` (`Romantic Bali Escape`) | Verified in `browser-smoke.mjs` logic; URL casing still mismatched | **PARTIAL** |
| `FT-14` | Destinations page filter + page refresh | Local | URL updates, reload keeps filter | URL stays `/destinations`, `"1 places to explore"`, reload resets to `17` | **FAIL (P2)** |
| `FT-15` | Destination detail travel style link (`Bali -> Honeymoon`) | Live + Local | Preserves `?destination=bali&style=Honeymoon` | Links `/packages?style=Honeymoon` -> drops Bali (shows 9 global trips) | **FAIL (P1)** |
| `FT-16` | Global search overlay (`"Bali"`) | Live + Local | Typed results + `ESC` close | Returns Bali (Destination), Romantic Bali Escape (Journey), Slow Travel in Bali (Journal); `ESC` closes | **PASS** |
| `FT-17` | Sorting (`recommended`, `low`, `high`, `duration`, `alpha`) | Code review | Sorted order synced to `?sort=` | Correctly implemented in [Pages.tsx#L30](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/Pages.tsx#L30) *(untested live click per permutation)* | **UNVERIFIED (runtime)** |
| `FT-18` | Browser back/forward across package filter changes | Code review | `setParams(next, {replace: true})` | Uses **`replace: true`**, so back button skips previous filter states! | **FAIL (P2)** |

---

## 3. Wishlist, Gallery, Accordions & Interactions

| ID | Scenario | Env | Expected | Actual | Result |
| --- | --- | --- | --- | --- | --- |
| `FT-19` | Add/remove wishlist & header badge | Local | Increments badge, persists `localStorage` | Count `0 -> 1`, persists | **PASS** |
| `FT-20` | Open wishlist drawer (empty & filled) | Live + Local | Drawer opens, `ESC` closes | Works; duplicate `"Close saved journeys"` button labels | **PARTIAL (P3)** |
| `FT-21` | Package photo gallery lightbox | Local | 3 unique photos, keyboard arrows, `ESC` | Opens & `ESC` works, **but `gal1 === gal3` (`2/3` unique)**; no Left/Right keys or focus trap | **FAIL (P2)** |
| `FT-22` | Package itinerary accordion | Local | Click Day 2 expands | `aria-expanded="true"` | **PASS** |
| `FT-23` | Package FAQ accordion | Local | Click FAQ 2 expands | `aria-expanded="true"` | **PASS** |
| `FT-24` | Hero carousel Next/Prev | Local | Cycles slides `01 -> 04` | All 4 slides render & update metadata | **PASS** |

---

## 4. Trip Planner (8-Step Wizard) Matrix

| ID | Scenario | Env | Expected | Actual | Result |
| --- | --- | --- | --- | --- | --- |
| `FT-25` | Open `/plan-your-trip?destination=Bali` | Local | Bali preselected | `prefilledFromQueryParam: []` (query param ignored!) | **FAIL (P1)** |
| `FT-26` | Step 1 empty validation | Live | Blocked w/ error | `"Choose at least one destination to continue."` | **PASS** |
| `FT-27` | Step 2 empty validation | Live | Blocked w/ error | `"Choose an approximate month to continue."` | **PASS** |
| `FT-28` | Step 2 past travel date (`2020-12` / `2020-01`) | Live + Local | Blocked (past date invalid) | **`min=null`; accepted**, progressed to Step 03 & Review | **FAIL (P1)** |
| `FT-29` | Step 3 empty departure city | Live | Blocked w/ error | `"Add the number of adults and your departure city."` | **PASS** |
| `FT-30` | Step 4 travel styles list | Live | All 8 brand styles selectable | Only 6 moods offered (missing Wellness, Wildlife, Group) | **FAIL (P2)** |
| `FT-31` | Step 5 empty budget | Live | Blocked w/ error | `"Choose a budget range to continue."` | **PASS** |
| `FT-32` | Step 6 (`Contact`) invalid phone `abcdefg` | Local | Blocked w/ phone format error | **Passed step 6** (`STEP 08 OF 08`) — fails only on server submit! | **FAIL (P2)** |
| `FT-33` | Step 7 (`Review`) Edit buttons | Live + Local | Edit button on all sections | Missing on `YOUR NOTES` & `CONTACT` (`hasEdit: false`) | **FAIL (P2)** |
| `FT-34` | Draft recovery after reload / revisit | Live + Local | Restores selections & step | Restores selections (`17` locally), **but resets to Step 01 & disables forward sidebar steps** | **PARTIAL (P2)** |
| `FT-35` | Select all 17 destinations & submit | Local API | `201 Created` | **HTTP `400` `"Please review the trip details."`** (API `max(16)`) + console error | **FAIL (P1)** |
| `FT-36` | Fixed header overlapping `CONTINUE` scroll target | Live | Clean click advances to Step 07 | One click scrolled button behind fixed header logo & navigated to `/` | **FAIL (P2)** |

---

## 5. Enquiry Form, Newsletter & API Boundary Matrix

| ID | Scenario | Env | Expected | Actual | Result |
| --- | --- | --- | --- | --- | --- |
| `FT-37` | Valid synthetic `POST /api/enquiries` | Local API | `201` + `referenceNumber` | `201 {"received":true,"referenceNumber":"AJ-270101-RAKYL","id":1}` (leaks `id`) | **PASS (minor P2)** |
| `FT-38` | Past date `2020-01` via API | Local API | `400` | **`201 Created`** | **FAIL (P1)** |
| `FT-39` | Missing consent / bad email / `budgetMin > budgetMax` | Local API | `400` + field errors | `400` with detailed `fields` map | **PASS** |
| `FT-40` | Honeypot `website` populated | Local API | Silent/generic rejection | `400` leaking `fields.website` rule | **FAIL (P2)** |
| `FT-41` | Oversized payload (40 KB > 32 KB) | Local API | `413 Payload Too Large` | **`500 Internal Server Error`** | **FAIL (P2)** |
| `FT-42` | Malformed JSON body | Local API | `400 Bad Request` | **`500 Internal Server Error`** | **FAIL (P2)** |
| `FT-43` | Rate limit (>8 req / 15 min) | Local API | `429 Too Many Requests` | `201, 201, 429, 429, 429, 429` | **PASS** |
| `FT-44` | CORS disallowed origin preflight | Local API | `403`, no ACAO header | `403`, `acao: null` | **PASS** |
| `FT-45` | Footer newsletter submit (`nl-audit@example.test`) | Local | Real backend subscribe API | Saved to `localStorage` only (`"Your update preference is saved on this device."`) | **FAIL (P1 — missing backend)** |
| `FT-46` | Live Vercel form submit (`POST /api/enquiries`) | Live | Persisted backend save | **NOT SUBMITTED** (no live backend exists in repo for Vercel; intentionally avoided mutating prod) | **UNVERIFIED (blocked by absent backend)** |
| `FT-47` | SQL injection string in `fullName` | Local API | Safely parameterized (no SQLi) | Hit `429` after rate-limit test; code verified parameterized `better-sqlite3` statements | **UNVERIFIED (runtime, safe by code)** |
| `FT-48` | XSS `<script>alert(1)</script>` in `message` | Local API | Stored inertly; escaped on render | `201` stored as plain text; React auto-escapes | **PASS** |
