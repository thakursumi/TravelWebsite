# Phase 02 — 10 Remaining Issues

Items remaining after Phase 02 (intentionally deferred to their assigned phases or blocked on external access/credentials):

| Issue / Area | Severity | Reason Deferred / Blocked | Target Phase |
| --- | --- | --- | --- |
| Live Vercel preview deploy verification (`ISS-001`) | **P0 (Verification)** | `vercel` CLI not installed; no Vercel credentials/token in environment | Phase 02 deploy step / owner action |
| Live cloud backend & database (`ISS-003`) | **P0** | Requires managed Postgres host (`DATABASE_URL`) + API deployment target + `VITE_API_BASE` | Phase 07 |
| Untrack `node_modules/` (`15,702` files) & `dist/` (`46` files) from git (`ISS-004`) | **P1 (Hygiene)** | `.gitignore` added & SQLite untracked; avoided mass 15,748-file staged deletion until owner confirms commit | Phase 03 / repo maintenance |
| Dependency vulnerabilities (`ISS-015`: 4 critical dev, 3 high, 13 mod) | **P1** | Major version bumps (`vite@8`, `vitest@4`, `react-router-dom@7`, `zod@4`) carry breaking API changes | Phase 04 |
| Homepage transfer `7.55 MB`, `CLS 0.383`, unused `10.8 MB` hero PNGs, missing `srcset`/AVIF/WebP (`ISS-014`, `ISS-020`, `ISS-021`, `ISS-023`) | **P1 / P2** | Media pipeline, asset replacement & font self-hosting scheduled in Phases 13–14 | Phases 13–14 |
| Technical SEO prerendering, `og-image.jpg`, JSON-LD (`ISS-018`) | **P1** | Requires static prerender pipeline + branded `1200×630` social share image | Phase 15 |
| Newsletter backend persistence & transactional emails (`ISS-019`) | **P1** | Requires deployed DB + email provider (Resend/Postmark) credentials | Phase 08 |
| Admin Panel, CRM, CMS, RBAC, Quotes, Bookings, Payments | **P1 (Missing)** | Green-field build-out across Phases 09–12 | Phases 09–12 |
| Monolithic `Pages.tsx` chunk & minified `styles.css` (`ISS-034`, `ISS-042`) | **P2 / P3** | Scheduled for Phase 03 modularization & design-system pass | Phase 03 |
| Real business info, verified social links, production privacy/terms (`ISS-037`) | **P2** | Requires verified company entity, address, phone, handles, legal copy | Phases 08 / 15 |
| Minor `320px` hamburger right-edge margin & `2560px` container cap (`ISS-044`) | **P3** | Small polish alongside Phase 03 design tokens (`brand: 130px` at `≤360px`) | Phase 03 |
| Move `@vitejs/plugin-react` & `concurrently` to `devDependencies`; remove unused `ScrollCue` (`ISS-042`) | **P3** | Cleanliness pass | Phase 03 |
| Live-device iOS Safari/Android Chrome + Axe-core AA sweep | **Unverified** | Emulated Chromium only used locally | Phases 06 / 16 |
