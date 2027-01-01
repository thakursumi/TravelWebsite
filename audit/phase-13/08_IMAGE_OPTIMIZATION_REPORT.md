# 08 — Image Optimization Report

**Phase:** 13 of 16  
**Pipeline:** Zero-dependency macOS `sips` batch generator → `public/images/responsive/*.jpg` + [imageVariants.ts](file:///Users/sumitthakur/Documents/TravelWebsite/src/data/imageVariants.ts)

## 1. Responsive Variant Footprint (`92` Variants across `46` Source JPEGs)

| Tier | Total Bytes | vs. Full Source (`24.75 MB`) | Target Viewport |
| --- | :---: | :---: | --- |
| Full source (`1344px`–`1672px`) | `24.75 MB` | Baseline | Desktop / Retina / Lightbox |
| `1024w` JPEG (quality `76`) | **`9.86 MB`** | **`-60.2%`** | Tablet / Medium desktop cards |
| `640w` JPEG (quality `76`) | **`4.09 MB`** | **`-83.5%`** | Mobile viewports |

## 2. Format Limitation Honesty Note

- Local environment checks confirmed `cwebp`, `avifenc`, `magick`, `ffmpeg`, and Python `PIL` are **not installed**, and macOS `sips` rejects `org.webmproject.webp` export (`Error 13`).
- Rather than installing heavy native npm binaries (`sharp` / `libvips`) unrequested, Phase 13 delivered **real multi-resolution JPEG `srcSet` + `sizes` + explicit `width`/`height`**, cutting mobile hero transfer from **`660,387 B` → `88,443 B` (`-86.6%`)** immediately!
- WebP/AVIF conversion remains an optional CI/CDN enhancement (e.g., Cloudflare Images / Vercel Image Optimization) when deployed on a supporting edge pipeline.
