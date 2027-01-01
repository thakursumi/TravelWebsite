# 02 — Trip Planner UI Transformation

**Route:** `/plan-your-trip` (also accepts `?destination=<id|slug|name>` and `?package=<slug>`)  
**Component:** `src/pages/PlannerPage.tsx`

## 1. Three-Column Desktop Concierge Layout

- **Left Rail (`230px`, sticky `top: 94px`):** Percentage progress indicator (`13%` → `100%`), linear bar, clickable step buttons for reached steps (`01–08` with checkmarks), privacy pill explaining local non-PII storage, and `Start over & clear draft` button.
- **Center Interactive Card:** Step eyebrow + mobile `Clear draft` button, optional restored-draft banner, smooth `AnimatePresence` transitions (`0.18s`, reduced-motion safe), inline `role="alert"` validation errors, and `Previous` / `Continue` / `Submit consultation request` controls.
- **Right Live Summary Sidebar (`260px`, sticky `top: 94px`, deep teal):** Real-time `Trip snapshot` updating destinations, dates, travellers, mood & pace, and indicative budget, with honest consultation disclaimer.

## 2. Step-by-Step Experience

1. **01 Where:** Search + `All` / `International` / `India` filter pills, `Open to suggestions` undecided card, and photography-led multi-select destination tiles (dynamic `destinations.length` = `18`). Supports `?package=<slug>` context banner (`Starting from sample itinerary: Romantic Bali Escape`).
2. **02 When:** `Still deciding on travel dates` toggle, future-only `<input type="month" min={currentMonthISO}>`, flexibility select, and duration select.
3. **03 Who:** Quick traveller-group pills (`Solo`, `Couple`, `Family`, `Friends`, `Group`) updating sensible defaults, explicit adult/child numeric inputs (`1–20` / `0–20`), departure city, and optional occasion. Zero sensitive identity fields collected.
4. **04 How:** `12` travel moods (`Relaxed`, `Romantic`, `Adventure`, `Luxury`, `Culture`, `Family`, `Wellness`, `Wildlife`, `Food experiences`, `Nature`, `Scenic journeys`, `Group`) + optional `Pace` (`Unhurried`, `Balanced`, `Active`) & `Stay style` (`Boutique`, `Heritage`, `Resort`, `Nature retreat`).
5. **05 Budget:** `5` INR per-person brackets + `Flexible / not decided yet` + honest **Rule-based sample matches** preview cards opening `/packages/:slug` in a new tab (never labeled "AI").
6. **06 Notes:** Click-to-append prompt chips (`Quiet boutique stays`, `Vegetarian-friendly dining`, `Step-free or minimal stairs`, etc.) + textarea with live `N / 3,000` counter.
7. **07 Contact:** Fresh session-only fields (`Full name`, `Phone`, `Email`, `Preferred contact method`, optional `Preferred time`), separate optional WhatsApp opt-in, and separate required privacy consent checkbox linking to `/privacy` (zero forced marketing consent).
8. **08 Review:** All `8` sections summarized with individual `Edit` buttons returning directly to the target step without clearing other answers, honest non-booking submission label, and genuine success card displaying the backend-returned `AJ-*` reference.
