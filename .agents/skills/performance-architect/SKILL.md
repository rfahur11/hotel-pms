---
name: performance-architect
description: >-
  Enforces Lighthouse 90+ web performance, zero sequential DB waterfalls (Promise.all),
  narrow Drizzle/SQL projections, database index coverage, CLS-free next/image responsive
  images, leaf-level client boundaries, dynamic lazy-loading, and SEO hygiene across Next.js + PostgreSQL.
  Trigger whenever creating or modifying any page, API route, Drizzle schema/query, upload route, or UI component in hotel-pms.
---

# Performance Architect Protocol (Lighthouse 90+ Gate)

Mandatory engineering guardrails for every feature, page, and API route in this repository.

---

## 1. Database & Query Hygiene (Zero Waterfalls)
1. **Parallel Queries (`Promise.all`)**: Never `await` independent DB queries sequentially in Server Components, Route Handlers, or Services. Always batch independent reads with `Promise.all([...])`.
2. **Narrow Column Projections**: Never pull entire heavy rows (`SELECT *`) in list/catalog endpoints when only a subset of fields is rendered. Explicitly select required columns.
3. **Zero Base64 Blobs in DB List Queries**: Uploaded images must be stored in object/blob storage (`@netlify/blobs` / Neon Object Storage / `public/uploads`) and referenced by short URL strings — never inline `data:image/...` Base64 payloads inside PostgreSQL list queries.
4. **Index Coverage (`index(...)`)**: Every high-frequency filter, foreign-key join, or sort column (`isActive`, `status`, `roomTypeId`, `checkInDate`, `checkOutDate`, `sortOrder`, `createdAt`) must have a PostgreSQL index in `src/db/schema.ts`.

---

## 2. Images, Media & Zero-CLS Layout
1. **`next/image` with Responsive `sizes`**: Use `next/image` (`<Image />`) for local & remote photos so Netlify/Next.js Image CDN serves optimized WebP/AVIF payloads with proper `sizes` attributes.
2. **Above-the-Fold Priority**: Hero / LCP images MUST set `priority` (or `fetchPriority="high"`) and explicit dimensions (`fill` inside fixed aspect container or explicit `width`/`height`).
3. **CLS Prevention**: Below-the-fold room, ballroom, and video thumbnails MUST load lazily (`loading="lazy"`) inside fixed `aspect-*` containers (`aspect-[4/3]`, `aspect-[16/9]`, `aspect-[9/16]`) so layout shift stays `CLS = 0`.
4. **Upload Compression & Size Caps**: Enforce max upload size (`<= 5 MB`) and allowed modern formats (`image/webp`, `image/jpeg`, `image/png`) on all upload routes, served with `Cache-Control: public, max-age=31536000, immutable`.

---

## 3. Client Bundle & Rendering Boundaries
1. **Server Components by Default**: Keep pages and data-fetching wrappers as React Server Components. Push `'use client'` strictly to interactive leaf components (forms, pickers, carousels, drawers).
2. **Lazy-Load Heavy Modals & Viewers**: Heavy modal dialogs, admin drawers, 360°/virtual-tour viewers, and rich charts MUST be imported via `next/dynamic(..., { ssr: false })` or conditional rendering so they do not bloat Initial / First Load JS.

---

## 4. SEO & Compression Checklist
1. **Metadata & Structured Data**: Public routes (`/`, `/rooms`, `/rooms/[slug]`, `/ballroom`) must export clean `title`, `description`, and OpenGraph metadata.
2. **Crawlability**: Maintain `src/app/robots.ts` and `src/app/sitemap.ts` (disallowing `/pms/*` and `/api/*` from search indexing).
3. **Pre-Completion Verification**: Run `npm run build` before marking any feature done and verify zero build errors and clean route chunking.
