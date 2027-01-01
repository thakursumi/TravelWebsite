# 06 — CSS & Font Optimization

**Phase:** 14 of 16

- **Isolated Admin CSS:** `AdminApp-BASRq37J.css` (`11.93 kB` / `2.96 kB` gz) loads exclusively on `/admin/*`; public pages never download admin styles.
- **Public CSS:** `index-SGZM5X7W.css` (`173.69 kB` / `32.44 kB` gz — `+0.31 kB` for `.skip-link` WCAG 2.2 AA rules).
- **Fonts:** `Cormorant Garamond` and `Manrope` load via Google Fonts `<link rel="preconnect">` in [index.html](file:///Users/sumitthakur/Documents/TravelWebsite/index.html) with `display=swap` (zero FOIT blocking). No font families were sacrificed or downgraded.
- **No layout thrash on skip-link:** Removed `transition: top` so keyboard focus snaps instantaneously to `top: 12px`.
