# 05 — JS Bundle Analysis & Vendor Splitting

**Phase:** 14 of 16  
**Config Updated:** [vite.config.ts](file:///Users/sumitthakur/Documents/TravelWebsite/vite.config.ts) (`build.rollupOptions.output.manualChunks`)

## 1. Before vs. After Production Chunks

| Chunk | Before | After | Gzip | Change / Benefit |
| --- | :---: | :---: | :---: | --- |
| App shell `index-*.js` | `370.25 kB` | **`90.59 kB`** | **`27.18 kB`** | **`-75.5%`** deploy invalidation footprint |
| `react-vendor-*.js` | Bundled in `index` | `163.92 kB` | `53.52 kB` | Cached `1y immutable` across deploys |
| `motion-vendor-*.js` | Bundled in `index` | `122.62 kB` | `40.96 kB` | Cached `1y immutable` across deploys |
| `Home-*.js` | `25.43 kB` | **`18.32 kB`** | **`6.30 kB`** | **`-28.0%`** route chunk |
| `AdminApp-*.js` | `112.41 kB` | `112.48 kB` | `22.94 kB` | Strictly lazy-loaded on `/admin/*` |
| `QuotationPortalPage-*.js` | `14.18 kB` | `14.25 kB` | `4.23 kB` | Strictly lazy-loaded on `/q/:token` |
| `EnquiryForm-*.js` | `97.33 kB` | `97.41 kB` | `27.80 kB` | Lazy-loaded only on forms |

Zero heavy chart libraries (`recharts`), calendar bundles, or Razorpay Checkout SDKs load on public browsing pages. Razorpay `checkout.js` is injected lazily exclusively when an authorized customer initiates checkout inside `/q/:token`.
