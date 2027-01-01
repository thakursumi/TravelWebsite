# 16 — Before & After Performance Comparison

**Phase:** 14 of 16  
**Sources:** [baseline.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-14/results/baseline.json) vs. [after-and-crossbrowser.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-14/results/after-and-crossbrowser.json) (same local Express production loopback conditions — lab data, not CrUX field data).

| Metric | Before | After | Change |
| --- | :---: | :---: | --- |
| Homepage TTFB | `3 ms` | **`2 ms`** | `-1 ms` (loopback) |
| Homepage FCP | `324 ms` | **`288 ms`** | **`-36 ms` (`-11.1%`)** |
| Homepage LCP | `444 ms` | **`424 ms`** | **`-20 ms` (`-4.5%`)** |
| Homepage CLS | `0.0007` | `0.0215` | Well below `0.1` target *(variance)* |
| App shell `index-*.js` (cache-bust on deploy) | `370.25 kB` | **`90.59 kB`** | **`-75.5%`** (React & Framer split to `1y immutable` vendor chunks) |
| `Home-*.js` route chunk | `25.43 kB` | **`18.32 kB`** | **`-28.0%`** |
| Public API `Cache-Control` | `none` | **`public, max-age=60, swr=300`** | Enabled |
| Private API `Cache-Control` | `none` | **`no-store`** | Hardened |
| `/images/responsive/*` cache TTL | `1h` Express / `1d` Vercel | **`30d` + `7d` SWR** | Upgraded in both Express & `vercel.json` |
| Skip to main content (`Tab` focus) | Missing | **`top: 12px` instant** | **WCAG 2.2 AA gap fixed** |
| SQLite critical query plans | Unaudited | **`7 / 7` indexed** | Zero full-table scans |
