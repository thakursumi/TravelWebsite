# 03 — Multi-Step Form Architecture

**State & Validation Engine:** `src/lib/planner.ts`  
**UI Orchestrator:** `src/pages/PlannerPage.tsx`

## 1. Navigation & Safety Guarantees

- **Strict step progression:** Clicking `Continue` invokes `validatePlannerStep(step, data)`. Disabled stepper buttons prevent jumping ahead past `maxReachedStep`, and `submit()` re-validates steps `[0, 1, 2, 4, 5, 6]` independently — never trusting UI disabled states alone.
- **Edit-from-review loop:** Clicking `Edit` on any review row navigates directly to that step while keeping all other state intact and keeping `maxReachedStep` at `7` so users can jump straight back to Review once corrected.
- **Duplicate-submission prevention:** `submittingRef` (`useRef(false)`) blocks concurrent clicks in addition to `disabled={sending}`.
- **Query prefill safety:** `?destination=` and `?package=` are normalized once on mount against canonical `destinations` / `packages` (`getPackage()`), rejecting bogus package IDs before submission.
- **Mobile scroll positioning:** `scrollCardTop()` smoothly scrolls the step card back into view beneath the sticky navbar after each step transition.
- **Error preservation:** Failed requests display `role="alert"` inline messages without clearing any completed step data, enabling instant retry.
