# 05 — Draft Persistence Report

**Key:** `localStorage['aurelia-trip-draft']`  
**Module:** `src/lib/planner.ts`

## 1. Privacy-Safe Version 2 Envelope

```json
{
  "version": 2,
  "savedAt": 1798791243000,
  "step": 5,
  "maxReachedStep": 5,
  "data": {
    "destinations": ["Bali", "Japan"],
    "month": "2027-07",
    "monthUndecided": false,
    "dateFlexibility": "Flexible by a few days",
    "travelDuration": "",
    "groupType": "Couple",
    "adults": 2,
    "children": 0,
    "occasion": "",
    "departureCity": "Mumbai",
    "styles": ["Culture", "Food experiences"],
    "pace": "Balanced",
    "stayStyle": "",
    "budget": "₹75,000 – ₹1.5 lakh",
    "notes": "Quiet boutique stays"
  }
}
```

## 2. Safeguards Verified

| Safeguard | Behaviour | Verification |
| --- | --- | --- |
| **No PII stored** | `fullName`, `email`, `phone`, `consent`, and `whatsapp` are destructured out before `JSON.stringify` | PASS (Vitest + Playwright `task-705`: verified `localStorage` lacked name, email, and phone on Step 7!) |
| **Legacy v1 migration** | Old drafts containing embedded PII silently strip contact fields on load and cap `step <= 6` | PASS (Vitest) |
| **14-day TTL expiration** | `savedAt` older than `DRAFT_TTL_MS` (`1,209,600,000 ms`) resets cleanly to blank initial state | PASS (Vitest) |
| **Corrupted JSON recovery** | Invalid JSON clears the broken key inside `try/catch` and initializes cleanly | PASS (Vitest + Playwright `'{corrupt json'`) |
| **Restored draft notice** | Displays banner explaining preferences were restored and contact info must be entered fresh | Implemented in `PlannerPage.tsx` |
| **Explicit deletion** | `Start over & clear draft` (desktop rail + mobile header) clears `localStorage` and resets all state | Implemented |
| **Auto-clear on success** | `clearPlannerDraft()` runs immediately upon backend `201` success | PASS (Playwright `task-705`: key is `null` after submit) |
| **No fake cloud sync** | Copy explicitly states preferences save *locally on this device* only | Verified visually (`planner-step8-review-1440.png`) |
