# 04 — Field Validation Matrix

**Shared Validators:** `src/lib/filters.ts`, `src/lib/planner.ts`, `server/src/validation/enquiry.ts`

| Step / Form | Field | Client Rule | Server Rule (Zod) | Invalid Example Rejected |
| --- | --- | --- | --- | --- |
| Step 01 | `destinations` | `>= 1` destination or `Open to suggestions` | `array(string).min(1).max(30)` | `[]` |
| Step 02 | `month` / `monthUndecided` | Required unless undecided; `YYYY-MM`, current month .. +5 yrs | `''` or `isValidFutureMonth()` | `2025-01` |
| Step 03 | `adults` | Integer `1..20` | Integer `1..20` | `0`, `-1`, `25` |
| Step 03 | `children` | Integer `0..20` | Integer `0..20` | `-1`, `25` |
| Step 03 | `departureCity` | Non-empty trimmed, max `100` chars | Max `100` chars | `"   "` |
| Step 04 | `styles`, `pace`, `stayStyle` | Optional allowlisted values | `array.max(15)` | Unknown values stripped on draft restore |
| Step 05 | `budget` | Must match `PLANNER_EXTENDED_BUDGETS` | `budgetMin <= budgetMax` | Empty string |
| Step 06 | `notes` | Optional, max `3,000` chars | Max `3,000` chars | `> 3,000` chars |
| Step 07 & Forms | `fullName` | Trimmed `2..100` chars | Trimmed `2..100` chars | `"A"` |
| Step 07 & Forms | `phone` | `isValidPhone()` (7–15 digits, valid chars) | Identical shared helper | `"123"` |
| Step 07 & Forms | `email` | `EMAIL_REGEX`, max `254` chars | `z.string().email().max(254)` | `"bad"` |
| Step 07 & Forms | `consent` | Required `true` (separate from WhatsApp opt-in) | `refine(Boolean)` | `false` |
| Forms | `website` (honeypot) | Hidden empty field | Accepted by Zod, rejected `400` by route handler | Non-empty bot input |
| Query | `?package=` | Must resolve via `getPackage()` | Max `120` chars | Bogus slug stripped |
