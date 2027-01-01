# 07 — Unified Enquiry Architecture

**Client:** `src/lib/api.ts` (`submitEnquiry`, `submitItinerary`)  
**Shared Form:** `src/components/EnquiryForm.tsx` (`mode='full' | 'quick'`)

## 1. All Entry Points Converge on One Client

| Source Surface | Component | Payload `type` | Context Preserved | Endpoint |
| --- | --- | --- | --- | --- |
| Package detail sidebar (`#enquire`) | `EnquiryForm` (`compact`) | `'package'` | `packageId`, `destination`, `packageTitle` | `POST /api/enquiries` |
| Contact page — Full tab | `EnquiryForm` (`mode='full'`) | `'contact'` | Optional destination | `POST /api/enquiries` |
| Contact page — Quick tab | `EnquiryForm` (`mode='quick'`) | `'contact'` | Streamlined contact + month + note | `POST /api/enquiries` |
| 8-step Trip Planner (`/plan-your-trip`) | `PlannerPage` | `'itinerary'` | `packageId` (validated), `destinations[]`, `travelDate`, `travelDuration`, `dateFlexibility`, `preferences[]`, `specialOccasion`, `requirements`, `budgetMin/Max` | `POST /api/itinerary-requests` |
| Destination detail / Homepage / Footer | Deep-links to `/plan-your-trip?destination=<id>` | — | Canonical destination ID preselected | — |

## 2. Shared Error & Timeout Handling (`src/lib/api.ts`)

- `12 s` `AbortController` timeout with clean user-facing retry message.
- Honest `404` static-deployment error message (`"The enquiry server is not connected on this preview deployment yet. No request was saved..."`).
- Validates `result.received === true && typeof result.referenceNumber === 'string'` before showing success — zero fake references possible.
- Duplicate-submission protection via `useRef(false)` in both `EnquiryForm` and `PlannerPage`.
