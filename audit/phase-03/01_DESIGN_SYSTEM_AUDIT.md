# Phase 03 — 01 Design System Audit

**Project:** Aurelia Journeys  
**Objective:** Elevate the existing editorial travel frontend into a cohesive, token-driven, WCAG 2.2 AA luxury design system without unnecessary dependencies or visual template bloat.

## Pre-Phase 03 Gaps Identified & Resolved

| Existing Gap | Resolution in Phase 03 |
| --- | --- |
| Hardcoded hex values & duplicated `:root` block in minified `src/styles.css` | Extracted authoritative tokens into [src/styles/tokens.css](file:///Users/sumitthakur/Documents/TravelWebsite/src/styles/tokens.css) + Tailwind theme in [tailwind.config.js](file:///Users/sumitthakur/Documents/TravelWebsite/tailwind.config.js) |
| Proposed `#64716F` muted color failed AA normal text on `#EDE6DA` (`4.10:1`) | Mathematically refined to `#505B59` (`5.68:1` on cream, `6.37:1` on ivory, `7.04:1` on white) |
| Missing reusable UI kit (toast, breadcrumb, filter chips, skeleton, tabs, tooltip, info/stay cards) | Created [src/components/ui/index.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/ui/index.tsx) & [Toast.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/ui/Toast.tsx) with **0 new npm dependencies** |
| Generic blank loading spinner on Suspense route transitions | Replaced with warm ivory/cream shimmer `<PageSkeleton />` |
| Missing active filter chip feedback & detail breadcrumbs | Wired `<FilterChip>` bar on `/destinations` & `/packages` + `<Breadcrumb>` on destination/package/article detail pages |
| Wishlist save/remove lacked immediate inline confirmation | Wired `<ToastProvider>` (`"Saved to your collection"` / `"Removed from saved journeys"`) |
| `PackageCard` lacked scannable truthful inclusions | Added hairline inclusion strip (`Transfers`, `Daily breakfast`, `Flights excl./incl.`) driven strictly by package fields |
| Scattered Framer Motion easing literals | Centralized into [src/lib/motion.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/lib/motion.ts) |
| `320px` header hamburger tight against right edge & `2560px` wide gutters | Tightened `≤360px` `.brand` to `118px` & capped ultrawide sections at `1440px` |
| `.detail-hero-meta` darkened accidentally over Bali hero pool | Restored `rgba(247, 243, 236, 0.92)` with dark text shadow |
| `120` `<11px` micro-text nodes down to `6–7px` | Eliminated all `<10px` text nodes across homepage (`0` below `10px`; `11px+` on eyebrows, captions, buttons, links, labels) |

## Benchmark Alignment
- **Aman / Belmond / Six Senses:** Quiet negative space, warm ivory/teal/champagne restraint, editorial serif-sans authority, zero neon/glassmorphism noise.
- **Black Tomato / Scott Dunn / Audley / Abercrombie & Kent:** Story-led discovery, crisp breadcrumbs, contextual filters, subtle tactile motion, calm luxury cards.
- **shadcn/ui / Motion.dev:** Clean accessible component APIs (`Button`, `Badge`, `Tabs`, `Tooltip`, `Breadcrumb`, `FilterChip`, `Skeleton`, `Toast`) powered solely by existing React + Tailwind + Framer Motion + Lucide stack.
