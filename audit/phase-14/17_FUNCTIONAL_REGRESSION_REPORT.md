# 17 — Functional & Regression Report

**Phase:** 14 of 16

| Check | Result | Detail |
| --- | :---: | --- |
| `npm run lint` | **PASS** | `0` errors, `0` warnings |
| `npm run typecheck` | **PASS** | `0` TS errors |
| `npm run test` | **PASS** | `8` test files, **`38 / 38` tests** (`1.01s`) |
| `npm run build` | **PASS** | `6.42s` (with `react-vendor` & `motion-vendor` split) |
| `vercel.json` CSP sync | **PASS** | Matches Express Razorpay Checkout & API origins |
| Skip-link keyboard navigation | **PASS** | `topPx: 12`, high contrast focus ring ([skip-link-focus-1440.png](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-14/screenshots/skip-link-focus-1440.png)) |
| Responsive `16`-viewport sweep | **PASS** | `320`–`2560px`, **`0` overflows** |
| Eager image load check (Chromium) | **PASS** | `0` broken images |
| Private `no-store` cache check | **PASS** | `/api/auth/me`, `/api/admin/overview`, `/api/portal/*` |
