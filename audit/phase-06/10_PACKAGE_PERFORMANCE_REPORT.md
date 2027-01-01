# 10 — Package Performance Report

**Build Tool:** Vite `5.4.21` + TypeScript `5.7.2` + React `18.3.1` lazy route splitting

## 1. Production Bundle Metrics (`task-596`)

| Chunk | Raw Size | Gzip Size | Notes |
| --- | --- | --- | --- |
| `dist/index.html` | `1.44 kB` | `0.62 kB` | Entry HTML |
| `dist/assets/index-QVJAxlyl.css` | `143.54 kB` | `27.98 kB` | Includes `tokens.css`, `base.css`, `phase04–06.css` (`+17.99 kB` raw / `+2.73 kB` gz from Phase 05) |
| `dist/assets/PackagesPage-BU0kOlZF.js` | `37.50 kB` | `11.36 kB` | Dedicated lazy route chunk (search, sidebar, cards, compare tray/modal, FAQs) |
| `dist/assets/DestinationsPage-BlCda_mW.js` | `8.85 kB` | `2.86 kB` | Independent route chunk |
| `dist/assets/DestinationDetailPage-Ck6mAZ_8.js` | `36.08 kB` | `12.35 kB` | Independent route chunk |
| `dist/assets/Home-CBDoxUUx.js` | `25.69 kB` | `9.15 kB` | Independent route chunk |
| `dist/assets/Pages-DAPkBuqV.js` | `155.12 kB` | `43.94 kB` | Remaining routes (`PackageDetailPage`, `PlannerPage`, etc.) |
| `dist/assets/index-CpqLs2nc.js` | `355.88 kB` | `115.32 kB` | Core app shell + vendor |

## 2. Runtime Performance Practices

- **Zero artificial loading delays:** Filtering, sorting, search, typo matching, and comparison execute synchronously in `< 1 ms` via `useMemo`.
- **Image loading discipline:** Hero image and first 2 package cards use `loading="eager"`; remaining cards use `loading="lazy" decoding="async"`.
- **No layout shift on comparison tray:** Fixed bottom tray renders only when selected, adding `padding-bottom: 84px` cleanly without jumping header/cards.
- **No extra dependencies:** Zero new runtime packages added (`0` bundle bloat from external search/slider/table libraries).
- **Pending media/CSS optimization (Phase 13/15):** AVIF/WebP responsive `srcset`, removing `4` unused hero PNG originals (`~10.83 MB`), and splitting `Pages.tsx` further into per-route chunks.
- **Lighthouse note:** No live Lighthouse score is reported for Phase 06 since no local Lighthouse CLI run was executed against this route in this phase.
