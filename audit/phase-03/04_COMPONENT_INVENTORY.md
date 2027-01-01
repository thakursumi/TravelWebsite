# Phase 03 — 04 Component Inventory

**UI Kit Location:** [src/components/ui/index.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/ui/index.tsx), [Toast.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/ui/Toast.tsx)  
**Shared App Components:** [Shared.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/Shared.tsx), [EnquiryForm.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/EnquiryForm.tsx), [ErrorBoundary.tsx](file:///Users/sumitthakur/Documents/TravelWebsite/src/components/ErrorBoundary.tsx)

| Category | Component | Variants / States | Status |
| --- | --- | --- | --- |
| Buttons | `Button`, `ButtonLink`, `IconButton`, `.text-link` | `primary`, `secondary`/`outline`, `gold`, `light`, `ghost`, `danger`, `loading` (`aria-busy` + spinner), `disabled`, animated gold underline sweep | Implemented |
| Badges | `Badge` | `ivory`, `ocean`, `gold`, `success`, `warning`, `error`, `info` | Implemented |
| Cards | `PackageCard`, `DestinationCard`, `JournalCard`, `InfoCard`, `AccommodationCard`, `ExperienceTile` | Hover elevation, image zoom, wishlist state, truthful inclusion strip (`Transfers`, `Meals`, `Flights`) | Implemented |
| Navigation | `Header`, Mobile Drawer, `Breadcrumb`, `Tabs` | Active route state, scrolled glass bar, focus trap, animated `layoutId` tab indicator, light/dark breadcrumbs | Implemented |
| Filtering & Search | `SearchDialog`, `PackageFilterControls`, `FilterChip` | Removable active chips, URL sync, empty state reset | Implemented |
| Overlays & Feedback | `WishDrawer`, `Lightbox`, `ToastProvider`/`useToast`, `Tooltip` | `ESC` close, focus trap & return, ArrowLeft/Right lightbox, `aria-live` auto-dismiss toast | Implemented |
| Forms | `EnquiryForm`, Planner controls | Default, focus ring, `aria-invalid`, error alert, submitting disabled, confirmation reference, retry | Implemented |
| Loading & Status | `Skeleton`, `PageSkeleton`, `EmptyState`, `ErrorBoundary` | Warm cream shimmer skeleton on Suspense routes, retry/home recovery | Implemented |
| Media | `Image`, `EditorialFrame` | `loading="lazy"/"eager"`, `decoding="async"`, safe SVG fallback, aspect-ratio frame | Implemented |
