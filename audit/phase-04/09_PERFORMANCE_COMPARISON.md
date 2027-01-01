# Phase 04 — 09 Performance Comparison

| Metric | Phase 01 Baseline | Phase 04 Current | Notes |
| --- | --- | --- | --- |
| `Home` JS chunk (gzip) | `5.05 kB` | `9.15 kB` | Added interactive hero, parallax, seasonal tabs |
| `index` JS chunk (gzip) | `109.11 kB` | `114.65 kB` | Includes `Header` mega menus, `Footer`, `Toast`, `ui` kit, `motion.ts` |
| CSS bundle (gzip) | `18.04 kB` | `23.90 kB` | Full design tokens, UI primitives, mega menu, 5-col footer |
| Homepage unique photo ratio | `13 / 31` unique (5× Kyoto, 4× Swiss) | **`23 / 23` unique (`0` duplicates!)** | 5 bespoke editorial JPEGs (`332–463 KB` each, quality 76) |
| Initial Hero Preload | Global `amalfi-coast.jpg` on every route | Active slide only (`fetchPriority="high"` on `/`) | Stops wasting 660 kB on non-home routes |
| Full interactive session transfer (incl. Hero slide 3 + Mega Menu + full scroll) | `7,733 KB` (single slide, no mega menu) | `10,212 KB` *(full QA walkthrough incl. extra slide & Santorini mega card)* | **Next big win (Phase 13/14):** transcode all JPEGs to responsive AVIF/WebP `srcset` (`480/800/1200/1600w`) + move `10.8 MB` unused hero PNGs outside `public/` to hit `≤1.5 MB` target |

> **Honest Note:** No Lighthouse performance score was fabricated; raw transfer remains high strictly because AVIF/WebP responsive `srcset` generation is scheduled for the dedicated Media/Performance phases (Phases 13–14).
