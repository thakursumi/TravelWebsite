# 18 — Final Master Issue Register

**Phase:** 16 of 16 — Final System Audit, Deployment Readiness & Go-Live Certification  
**Project:** Aurelia Journeys  
**Sources:** Phase 01 baseline (`ISS-001`–`ISS-044`) + Phase 15 hardening (`SEC-P15-01`–`09`, `SEO-P15-01`–`02`) + Phase 16 deployment gaps.

| Classification | Count | Key Issue IDs & Details |
| --- | :---: | --- |
| **Confirmed resolved (code & isolated QA)** | **`45`** | `ISS-002`, `ISS-005`–`014` *(lab)*, `ISS-016`–`019` *(CSR note)*, `ISS-021` *(JPEG `srcSet`)*, `ISS-022` *(17/18)*, `ISS-024`–`036`, `ISS-038`–`041`, `ISS-043`–`044`, plus **all `9` Phase 15 security/SEO issues** (`SEC-P15-01`–`09`, `SEO-P15-01`–`02`) |
| **Partially resolved** | **`4`** | `ISS-004` (`.gitignore` + SQLite untracked; `node_modules/` & `dist/` remain tracked pending owner cleanup) · `ISS-020`/`ISS-023` (Santorini Slot 2 awaits quota reset; WebP/AVIF pending) · `ISS-042` (`@vitejs/plugin-react` & `concurrently` in `dependencies`) · Phase 16 deployment manifests created (`Dockerfile`/`railway.json`/`render.yaml`), awaiting cloud account |
| **Blocked by external access** | **`6`** | **`ISS-001`** (P0: live Vercel still serves stale `b687de1f` with `404`s) · **`ISS-003`** (P0: cloud backend & managed DB not hosted; storefront reads static seed) · Razorpay credentials/KYB · Email creds + `SPF`/`DKIM`/`DMARC` · Meta WhatsApp verification & templates · Google Search Console / S3/R2 media bucket |
| **Blocked by business / legal decision** | **`1`** | **`ISS-037`** (P1/P2: demo disclosures remain until owner supplies real legal entity, address, phone, GSTIN, verified socials, Privacy/Terms/Cancellation policy) |
| **Unresolved (scheduled upgrade PRs)** | **`1`** | **`ISS-015`** (P1: `npm audit` `20` advisories — `3` runtime require major upgrades `zod@4`, `react-router-dom@7`; `17` dev/build-only) |
| **Unverified** | **`3`** | Live Vercel headers post-deploy · Real Lighthouse 4G / CrUX metrics · Firefox/WebKit CI & physical iOS/Android device tests |

> **Escalation Rule:** Zero critical code defects remain unfixed locally. Only **external deployment, hosted DB, provider credentials, legal sign-off, and major-version upgrades** keep live commercial launch in **`NOT READY`** status today.
