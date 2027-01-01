# 10 — API Performance Report

**Phase:** 14 of 16  
**Source:** [baseline.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-14/results/baseline.json) & [after-and-crossbrowser.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-14/results/after-and-crossbrowser.json)

| Endpoint | Before Median (ms) | After Median (ms) | `Cache-Control` After |
| --- | :---: | :---: | --- |
| `/api/destinations` | `2.05` | `1.58` | `public, max-age=60, stale-while-revalidate=300` |
| `/api/packages` | `1.42` | `2.61` | `public, max-age=60, stale-while-revalidate=300` |
| `/api/categories` | `0.70` | `0.68` | `public, max-age=60, stale-while-revalidate=300` |
| `/api/journal` | `0.57` | `0.76` | `public, max-age=60, stale-while-revalidate=300` |
| `/api/settings/public` | `0.51` | `0.49` | `public, max-age=60, stale-while-revalidate=300` |
| `/api/auth/me` | — | — | **`no-store`** |
| `/api/admin/overview` | — | — | **`no-store`** |
| `/api/portal/quotations/:token` | — | — | **`no-store`** |

All read-only catalog APIs respond in **`0.49–2.61ms` median** locally (SQLite WAL in-process). Note: local loopback variance is `±1ms`; real production latency will depend on network RTT and hosting region.
