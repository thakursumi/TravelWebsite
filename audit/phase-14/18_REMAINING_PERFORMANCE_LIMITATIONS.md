# 18 — Remaining Performance & Testing Limitations

**Phase:** 14 of 16

1. **No Lighthouse CLI / real-user CrUX data locally:** Lab timings reflect unthrottled loopback Express (`LCP 424ms`, `FCP 288ms`). Run Lighthouse CI (4G mobile throttling) and Real User Monitoring (e.g., Vercel Speed Insights / Web Vitals beacon) against the deployed production URL once live.
2. **Firefox & WebKit Playwright binary revision mismatch:** Local cache holds `firefox-1572` and `webkit-2388`, whereas Playwright `1.64.1` targets `firefox-1555` and `webkit-2370`. Run `npx playwright install firefox webkit` in CI to verify Gecko/Safari rendering directly.
3. **Physical device & assistive technology testing:** Screen readers (VoiceOver, NVDA, TalkBack) and real mobile hardware were unavailable in this environment.
4. **WebP / AVIF transcoding:** Delivered multi-resolution JPEG `srcSet` (`-86.6%` mobile hero bytes); edge/CI WebP/AVIF transcoding remains recommended.
5. **Express HTTP compression:** Reverse proxies (Vercel, Cloudflare, Nginx) apply Brotli/Gzip automatically. If deploying bare Node without a fronting proxy, add `compression` middleware.
6. **Public CSS consolidation:** `index-SGZM5X7W.css` (`173.69 kB` / `32.44 kB` gz) aggregates phased CSS modules cleanly; PurgeCSS/unification can trim unused legacy rules from `Pages.tsx` in Phase 15.
7. **20 npm audit advisories (from Phase 01):** Tracked for dependency hardening / CI review during Phase 15 security & release readiness.
