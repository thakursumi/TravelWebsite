# 14 — Cross-Browser Test Matrix

**Phase:** 14 of 16  
**Raw Data:** [after-and-crossbrowser.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-14/results/after-and-crossbrowser.json)

| Browser Engine | Environment | Result | Notes |
| --- | --- | :---: | --- |
| **Chromium** | Playwright `1.64.1` (`chromium-1248`/`1255`) | **PASS** | `h1` rendered, `overflowX: false`, `eagerBroken: 0`, `pageErrors: []`, `/packages` rendered cleanly. |
| **Firefox** | Cache contains `firefox-1572`, Playwright `1.64.1` expects `firefox-1555` | **Blocked / Unverified** | Binary revision mismatch — cannot launch without downloading `firefox-1555`. Not falsely claimed passing. |
| **WebKit** | Cache contains `webkit-2388/pw_run.sh`, Playwright `1.64.1` expects `webkit-2370` | **Attempted (`FAIL`)** | Mismatched runner binary revision against Playwright `1.64.1` protocol. Recommend running `npx playwright install firefox webkit` in CI to verify Safari/Gecko. |

*Physical mobile devices (iOS Safari / Android Chrome hardware) were not available; mobile checks used emulated viewports.*
