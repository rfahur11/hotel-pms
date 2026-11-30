# SYSTEM_STATE: `hotel-pms`

> **Status**: Implemented (All 10 Steps Complete — Verified via Vitest, ESLint, Next.js 16 Build)
> **Tech Stack**: Next.js 16.4.6, React 19.3.0, PostgreSQL 16, Drizzle ORM 0.45.4, Zod 4.6.7

## Feature Checklist
- [x] Step 1: Project scaffold, root contract & Docker PostgreSQL
- [x] Step 2: Core Drizzle schema & seed data
- [x] Step 3: Concurrency-safe availability & booking service
- [x] Step 4: Dual-payment webhook & guest folio settlement
- [x] Step 5: Staff RBAC (`proxy.ts`) & OpenAPI `/api-docs`
- [x] Step 6: Public Booking & Guest Lookup APIs
- [x] Step 7: Front-Desk PMS & Housekeeping APIs
- [x] Step 8: Public Booking Engine UI
- [x] Step 9: Internal Staff PMS Dashboard UI
- [x] Step 10: E2E verification, docs & knowledge sync

## Component & Code Map
| Component | Path | Status |
| :--- | :--- | :--- |
| Implementation Plan | `plan_hotel_pms.md` | Complete |
| Architecture & API Docs | `docs/architecture.md`, `docs/api_specification.md` | Synced |
| Drizzle Schema & Seed | `src/db/schema.ts`, `src/db/seed.ts`, `drizzle/migrations/0000_lame_zodiak.sql` | Ready (awaiting live Postgres) |
| Core Services | `src/services/availability.ts`, `booking.ts`, `payment.ts`, `folio.ts`, `pms.ts` | Tested |
| Auth & Security | `src/lib/auth.ts`, `src/lib/security.ts`, `src/proxy.ts` | Tested |
| Public Booking UI | `src/app/page.tsx`, `src/app/checkout/page.tsx`, `src/app/booking/` | Built |
| Staff PMS UI | `src/app/pms/page.tsx`, `src/app/pms/rooms/page.tsx`, `src/app/pms/folios/[bookingId]/page.tsx` | Built |
| API Explorer | `src/app/api/openapi.json/route.ts`, `src/app/api-docs/page.tsx` | Built |
| Automated Tests | `tests/booking-availability.test.ts`, `payment-folio-security.test.ts`, `auth-rbac.test.ts`, `settings.test.ts`, `social-highlights.test.ts` | 24/24 Passing |
| Social Video Highlights | `src/services/social.ts`, `src/components/SocialHighlightsSection.tsx`, `src/app/pms/social/page.tsx` | Implemented |
| Dynamic Branding & Themes | `src/services/settings.ts`, `src/lib/themes.ts`, `src/app/pms/settings/page.tsx` | Implemented |
| Demo Deployment Kit | `Dockerfile`, `deploy/Caddyfile.example`, `deploy/README.md` | Ready |
| Hotel Paradise Sidareja Demo | `src/db/seed-paradise.ts`, `public/images/paradise/`, `src/components/BallroomInquiryModal.tsx` | Built & Verified |
| Smart Delta-Sync Pulse | `src/services/sync.ts`, `src/app/api/sync/pulse/route.ts` | Ultra-compact (<100B) serverless fingerprint |
| Live Sync Client Hook | `src/hooks/useServerlessLiveSync.ts`, `src/components/LiveSyncWatcher.tsx` | 10s visibility-gated polling + focus guard |
| Cross-Tab BroadcastChannel | `src/lib/broadcast.ts`, `src/components/ui/ToastContainer.tsx` | <100ms multi-tab instant sync + toast notifications |
