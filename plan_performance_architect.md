# Performance Architect Plan (`Lighthouse 90+` & `Zero Waterfalls`)

- [x] Sub-Step 1: Install `performance-architect` Skill & Mandatory Rule
  - Create `.agent/skills/performance-architect/SKILL.md` covering image optimization (`next/image`, `priority`, `aspect-*`), zero Base64 blobs in list queries, `Promise.all` parallel DB queries, narrow Drizzle `select` projections, DB `index(...)` coverage, leaf-level `'use client'` boundaries, `next/dynamic` lazy loading for heavy modals/viewers, and SEO/compression headers.
  - Add mandatory `performance-architect` rule in `AGENTS.md`.

- [x] Sub-Step 2: Audit & Fix DB Waterfalls + Missing Drizzle Indexes
  - Add `index(...)` on high-frequency filter/sort columns in `src/db/schema.ts` (`isActive`, `status`, `sortOrder`, `roomTypeId`, `createdAt`).
  - Refactor `src/app/page.tsx`, `src/app/rooms/page.tsx`, `src/app/ballroom/page.tsx`, and `src/services/*` to use `Promise.all(...)` and narrow `select` fields.
  - Push indexes to Neon Postgres (`npx drizzle-kit push --force`).

- [x] Sub-Step 3: Optimize Images, Client JS Bundle & SEO/Compression
  - Audit `<img>` -> `next/image` (with `priority` on hero, `sizes`, fixed `aspect-*` containers to prevent CLS).
  - Lazy-load heavy modals/drawers/viewers with `next/dynamic` and trim broad `'use client'` boundaries.
  - Add `src/app/robots.ts` and `src/app/sitemap.ts` for SEO.
  - Verify `npm test`, `npm run lint`, and `npm run build` (report First Load JS & before/after summary).
