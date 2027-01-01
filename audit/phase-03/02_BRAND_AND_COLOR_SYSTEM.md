# Phase 03 — 02 Brand & Color System

**Authoritative Source:** [src/styles/tokens.css](file:///Users/sumitthakur/Documents/TravelWebsite/src/styles/tokens.css) · **Tailwind Config:** [tailwind.config.js](file:///Users/sumitthakur/Documents/TravelWebsite/tailwind.config.js)

Every foreground/background pair below was mathematically verified for **WCAG 2.2 AA (`≥4.5:1` normal text)**.

| Semantic Token | Hex / Value | Verified Contrast Pair | Ratio | WCAG 2.2 |
| --- | --- | --- | --- | --- |
| `--color-primary` | `#10272B` | on `#F7F3EC` Ivory / `#FFFFFF` | `14.09:1` / `15.59:1` | **AA/AAA PASS** |
| `--color-secondary` | `#1A383D` | `#F7F3EC` text on `#1A383D` | `11.32:1` | **AA/AAA PASS** |
| `--color-accent` | `#C8A477` | `#10272B` ink on `#C8A477` / on `#10272B` | **`6.70:1`** | **AA PASS** |
| `--color-accent-light` | `#EBD1AE` | on `#10272B` dark | **`10.59:1`** | **AAA PASS** |
| `--color-accent-ink` | `#6C5232` | on `#F7F3EC` / `#EDE6DA` / `#FFFFFF` | `6.57:1` / `5.86:1` / `7.26:1` | **AA PASS** |
| `--color-accent-editorial` | `#7A5B36` | on `#F7F3EC` / `#EDE6DA` | `5.62:1` / `5.01:1` | **AA PASS** |
| `--color-bg` | `#F7F3EC` | `#171E20` ink on `#F7F3EC` | `15.27:1` | **AAA PASS** |
| `--color-surface` | `#EDE6DA` | `#171E20` ink on `#EDE6DA` | `13.62:1` | **AAA PASS** |
| `--color-surface-elevated` | `#FFFFFF` | `#171E20` ink on `#FFFFFF` | `16.89:1` | **AAA PASS** |
| `--color-text-secondary` | `#505B59` | on `#F7F3EC` / `#EDE6DA` / `#FFFFFF` | `6.37:1` / `5.68:1` / `7.04:1` | **AA PASS** |
| `--color-text-subtle` | `#5B6361` | on `#F7F3EC` / `#FFFFFF` | `5.58:1` / `6.17:1` | **AA PASS** |
| `--color-text-on-dark-muted` | `#D0D7D4` | on `#0C1E21` footer | `11.73:1` | **AAA PASS** |
| `--color-success` / `-bg` | `#2B5B42` / `#E3EFE7` | status badge/toast | `6.63:1` | **AA PASS** |
| `--color-warning` / `-bg` | `#7A5116` / `#F7EFE0` | status badge | `6.09:1` | **AA PASS** |
| `--color-error` / `-bg` | `#8C2F27` / `#F9E8E5` | error alert/badge | `6.94:1` | **AA PASS** |
| `--color-info` / `-bg` | `#1A4A57` / `#E3EFF2` | info badge | `8.28:1` | **AAA PASS** |
| `--color-border` / `-strong` | `#DDD5C8` / `#B9AE9C` | hairlines & controls | Decorative | — |
| `--color-focus-ring` | `#B48449` | `2px solid` + `3px` offset | High visibility | — |

> **Design Note:** Proposed `#64716F` scored `4.10:1` on `#EDE6DA` Cream (fails AA normal text). Darkening slightly to `#505B59` keeps the identical understated mineral-sage feel while guaranteeing **`≥5.68:1`** everywhere. Decorative champagne gold `#C8A477` is restricted to fills (paired with `#10272B` ink), borders, and dark-surface accents — never used as light-surface text.
