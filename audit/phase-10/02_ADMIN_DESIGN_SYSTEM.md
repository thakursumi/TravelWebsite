# 02 — Admin Design System

**Phase:** 10 of 16  
**Stylesheet:** [admin.css](file:///Users/sumitthakur/Documents/TravelWebsite/src/styles/admin.css) (`8.84 kB` built / `2.37 kB` gzip)

## 1. Visual Direction

The admin console translates Aurelia Journeys' editorial luxury identity into a restrained, high-density enterprise workspace inspired by operational clarity (clean borders, neutral surfaces, scannable tables, zero decorative glassmorphism or gradients outside the login backdrop).

## 2. Color Palette & Roles

| Token / Usage | Hex | Contrast Pairing |
| --- | --- | --- |
| Sidebar / primary action fill | `#10272b` (Deep Teal) | `#f7f3ec` text |
| Login backdrop gradient end | `#1a383d` (Forest Teal) | `#f7f3ec` card |
| Canvas background | `#f3f2ee` (Warm Neutral) | `#171e20` text |
| Elevated surface (panels/topbar/drawer) | `#ffffff` | `#10272b` / `#505b59` text |
| Subtle surface / table header / day card | `#faf9f6` | `#505b59` uppercase headers |
| Active nav item / accent button | `#c8a477` (Champagne Gold) | `#10272b` bold text |
| Secondary accent / eyebrows / meta | `#785936` / `#9f7948` | `#fff` / `#f7f3ec` surface |
| Hairline borders & dividers | `#ddd5c8` / `#e2dcd1` / `#ece7dd` | Structural separation |
| Status: Published / Active / Won / Subscribed | `#dcefe6` bg / `#16513c` text | Semantic positive |
| Status: Draft / New / Reviewing | `#f5ebd7` bg / `#6b4e24` text | Semantic warning |
| Status: Archived / Disabled / Unsubscribed / Closed | `#e9e9e7` bg / `#4f5554` text | Semantic muted |
| Danger / Error alert | `#fbeeee` bg / `#7c2424`–`#8f2d2d` text | Semantic destructive |

## 3. Typography & Layout Rhythm

- **Primary UI font:** `var(--font-sans)` (`Manrope`) for tables, KPIs, navigation, forms, and action labels.
- **Brand wordmark & login headline:** `var(--font-display)` (`Cormorant Garamond`) reserved strictly for the `Aurelia` sidebar mark (`22px`) and login `<h1>` (`36px`).
- **Shell grid:** `248px minmax(0, 1fr)` on desktop (`>960px`); single column with fixed off-canvas drawer (`translateX(-100%)`, `visibility: hidden`, `pointer-events: none` when closed) on `<=960px`.
- **Sticky topbar:** `64px` height, `z-index: 30`, truncating page heading (`ellipsis`) paired with global search dropdown (`z-index: 60`).
- **Drawers:** Right-aligned slide-over (`min(640px, 100%)`, backdrop `z-index: 120`, scrollable body) for Destination editing, Package + Itinerary Builder editing, Enquiry notes, Customer creation, and Staff provisioning.

## 4. Reusable Component Patterns

- **KPI Grid (`.adm-kpi-grid`):** Balanced `3 × 2` desktop grid (`repeat(3, minmax(0, 1fr))`), `2` columns at `<=960px`, `1` column at `<=520px`. Polished in this phase after screenshot review flagged a `5 + 1` orphan wrap at `1440px`.
- **Horizontal Bar Charts (`.adm-bars`):** Lightweight zero-dependency CSS track/fill bars (`#10272b` and `#9f7948`) with tabular numeric counts on the right.
- **Data Tables (`.adm-table-wrap` + `.adm-table`):** Horizontal scroll wrapper on narrow screens (`min-width: 660px`), row action groups (`.adm-table-actions`), consistent status pills (`.adm-status`).
- **Kanban Board (`.adm-kanban`):** `6` equal status columns (`minmax(220px, 1fr)`) with `overflow-x: auto`, drag-and-drop plus keyboard-accessible `<select>` status fallback.
- **Buttons (`.adm-btn`):** Primary filled (`#10272b`), Ghost outline (`is-ghost`), Gold primary-highlight (`is-gold`), Danger outline (`is-danger`), compact table variant (`adm-btn-sm`, `30px` height).
- **Forms (`.adm-form-grid`, `.adm-field`):** 2-column responsive form grid collapsing to 1 column at `<=960px`; `.full` spans both columns.
- **Toasts:** Reuses the Phase 03 `ToastProvider` / `useToast` system from [src/components/ui](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/ui/Toast.tsx).

## 5. Minor Visual Polish Notes Observed

1. **Sticky sidebar in `fullPage: true` captures:** Because `.adm-sidebar` uses `position: sticky; height: 100vh`, very tall full-page screenshots (`admin-destinations-1440.png`) render the dark teal rail at `900px` viewport height while the table extends below; in live browser scrolling, the sidebar stays pinned cleanly.
2. **Kanban search input width:** In [admin-enquiries-kanban-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/screenshots/admin-enquiries-kanban-1440.png), the placeholder `"Search ref, name, email, destination…"` clips near `email, d` because `.adm-toolbar input` uses browser default width. Setting `min-width: 260px` is a low-priority follow-up.
3. **Transient toast overlap over drawer:** In [admin-itinerary-builder-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-10/screenshots/admin-itinerary-builder-1440.png), rapid consecutive actions triggered 3 bottom-right toasts overlapping Day 02–03 inside the slide-over drawer transiently until dismissal.
4. **Bundle separation verified:** `AdminApp-C7Ulil7u.css` (`8.84 kB`) does not modify public stylesheet `index-BtIEoE6-.css` (`173.32 kB`).
