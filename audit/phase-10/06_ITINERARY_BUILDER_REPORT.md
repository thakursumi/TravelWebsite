# 06 — Visual Itinerary Builder Report

**Phase:** 10 of 16  
**Implementation:** Inside `PackagesView` in [AdminCatalogModules.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/pages/admin/AdminCatalogModules.tsx#L334-L515)  
**Validation:** [admin.ts](file:///Users/sumitthakur/Documents/TravelWebsite/server/src/routes/admin.ts#L346-L492)

## 1. Interactive Editing Controls

Each package opens a right-aligned drawer containing the **Visual Itinerary Builder**, showing live synced day count in the header (`Visual Itinerary Builder (N days synced)`):

| Control | Behavior |
| --- | --- |
| **Add day** | Appends a new day (`Day N+1`), automatically increments `durationDays` and recalculates `durationNights = Math.max(0, days - 1)`. |
| **Move up / down** (`↑` / `↓`) | Swaps adjacent day cards and re-indexes `day` numbers sequentially `1..N`. Buttons disable at list boundaries (`i === 0` / last). |
| **Duplicate day** | Inserts a clone immediately after the selected day and re-indexes `1..N`. |
| **Remove day** | Removes the selected day (disabled when only `1` day remains) and re-indexes `1..N`. |
| **Inline Title & Description** | Direct controlled inputs (`adm-input`, `adm-textarea`) for each day with accessible `aria-label` attributes on icon controls. |

## 2. Double-Layer Synchronization & Validation

1. **Client-side:** Every structural mutation keeps `durationDays === dayWiseItinerary.length`, `durationNights === Math.max(0, length - 1)`, and `day === index + 1`.
2. **Server-side (`PATCH /api/admin/packages/:id`):**
   - Validates each day against `itineraryDaySchema` (`day: int 1..30`, `title: 2..120 chars`, `description: 5..800 chars`).
   - Rejects mismatched payloads with `400 Bad Request`: *"Itinerary has X days but durationDays is Y. Keep them synchronized."*
   - Re-normalizes day numbering `1..N` prior to persisting JSON into `travel_packages.itinerary_json`.
   - Records `package.updated` with `{ days: nextDays, status }` in `audit_logs`.

## 3. Verification Evidence

- **E2E result (`phase-10-qa.json`):** `itineraryBuilderSynced7Days: true` — opened `Romantic Bali Escape` (`6D / 5N`), added Day `07` via the Visual Itinerary Builder, saved, and confirmed `7` days persisted in SQLite (`Saved Romantic Bali Escape (7 days)` toast visible in [admin-enquiries-kanban-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/screenshots/admin-enquiries-kanban-1440.png)).
- **Visual screenshot:** [admin-itinerary-builder-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/screenshots/admin-itinerary-builder-1440.png) shows `Visual Itinerary Builder (7 days synced)` with clean stacked `Day 01`–`Day 03` cards and action icon buttons.

## 4. Known Limitations

- Reordering uses accessible Up/Down buttons rather than pointer drag-and-drop (avoids adding `@dnd-kit` and guarantees keyboard operability).
- Day-level accommodation links, meal tags, images, transfer metadata, and PDF itinerary preview export from inside the admin drawer are not yet integrated (public package PDF export exists via `src/lib/itineraryPdf.ts`).
