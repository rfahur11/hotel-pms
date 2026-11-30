# Smart Delta-Sync Architecture for Serverless Deployments (Vercel & Netlify)

This plan implements a serverless-safe, zero-WebSocket, zero-long-lived SSE architecture using high-speed version fingerprints (`/api/sync/pulse`), visibility-aware client polling, and browser `BroadcastChannel` for <100ms multi-tab sync.

## Implementation Tasks

- [x] Sub-Step 1: Create Lightweight Version Fingerprint Endpoint (`/api/sync/pulse`)
  - Create `src/app/api/sync/pulse/route.ts` with `export const dynamic = 'force-dynamic'`
  - Single fast PostgreSQL SQL query aggregating max `updated_at` (or `created_at`) epochs and entity counts for:
    - Reservations (`bookings` table): `r: [epoch, count]`
    - Ballroom Inquiries (`ballroom_inquiries` table): `b: [epoch, count]`
    - Physical Rooms (`rooms` table): `m: [epoch, count]`
    - Social Highlights (`social_highlights` table): `v: [epoch, count]`
    - Hotel Settings (`hotel_settings` table): `s: epoch`
  - Ultra-compact JSON response (<150 bytes) with `Cache-Control: no-store, no-cache, must-revalidate`
  - Automated tests in `tests/sync-pulse.test.ts`
  - Checkpoint & verification

- [x] Sub-Step 2: Build Reusable `useServerlessLiveSync` Client Hook
  - Create `src/hooks/useServerlessLiveSync.ts`
  - Maintain last-known fingerprint in `useRef`
  - Poll `/api/sync/pulse` on a 10s interval only when `document.visibilityState === 'visible'` and no input/textarea/select is focused
  - Add instant trigger on `visibilitychange` and window `focus`
  - Detect specific delta category (`bookings` -> "Pesanan kamar baru masuk", `ballroom` -> "Permintaan Ballroom baru masuk", etc.)
  - Fire `router.refresh()` and toast notification on delta
  - Integrate hook into PMS layouts/pages

- [x] Sub-Step 3: Instant Cross-Tab Sync via `BroadcastChannel` + Mutation Invalidation
  - Create browser broadcast helper (`BroadcastChannel('paradise-sync')`)
  - Connect mutations (`rooms`, `packages`, `ballroom`, `social`, `settings`) to broadcast updates
  - Wire listener in storefront client layout so changes in PMS propagate across tabs in <100ms
  - Validate `export const dynamic = 'force-dynamic'` and `revalidatePath('/', 'layout')`
  - Run full test suite & production build
