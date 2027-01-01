# 08 — Enquiry Functionality Report

**Form Component:** `src/components/EnquiryForm.tsx`  
**API Endpoint:** `POST /api/enquiries` (`server/src/index.ts`, validated via Zod + Helmet + rate-limiter `8 req / 15 min` + honeypot)

## 1. Package Context Propagation

Phase 07 added an optional `packageTitle` prop to `EnquiryForm.tsx`:
- Context banner displays: `Planning Romantic Bali Escape in Bali`
- Payload sends: `type: 'package'`, `destination: destination.name`, `packageId: pkg.id`, plus validated traveller fields (`fullName`, `email`, `phone`, `travelDate`, `departureCity`, `adults`, `children`, `contactPreference`, `message`, `consentGiven`, hidden honeypot `website`).
- Trip planner CTA preserves canonical destination context: `/plan-your-trip?destination=<id>` (verified on all `18/18` routes).

## 2. Isolated End-to-End Persistence Verification (`task-634`)

Tested against an isolated temporary SQLite database (`/tmp/aurelia-p7-qa.sqlite`, deleted after test):

- Synthetic submission: `QA Test Traveller`, `+91 98765 00000`, `qa.phase07@example.invalid`, `2027-06`, consent checked.
- UI confirmation returned reference matching `AJ-*` inside `role="status"` region.
- Direct SQLite row inspection confirmed:
  ```json
  { "type": "package", "destination": "Bali", "package_id": "romantic-bali-escape" }
  ```
- Real user database (`server/data/aurelia.sqlite`) remained untouched (`0` test records added).

## 3. Production Honesty & Limitations

- Form footer and confirmation copy clearly identify demonstration status (`"No payment required. Sample demonstration enquiry form."`).
- No transactional email / CRM / WhatsApp dispatch exists yet — when deployed statically without `VITE_API_BASE`, `src/lib/api.ts` displays an honest `404` unconfigured-server notice instead of faking success.
- Validation safeguards preserved from Phase 02: past travel month rejected (`min={currentMonthISO}` + Zod check), phone 7–15 digits regex, duplicate-submit `useRef` guard, accessible error `role="alert"` labels.
