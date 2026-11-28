# Implementation Plan: Hotel PMS & Public Booking Engine (`hotel-pms`)

> **Scope Tier**: Greenfield / Core (Full-Stack Hybrid: Public Booking Engine + Internal PMS)
> **Operational Mode**: Mode 3 (Cloud / PostgreSQL Web Application)

## 📌 Tech Stack Baseline & Version Lock
- **Primary Runtime/Framework**: Next.js `16.4.6` (Verified via `npm view next version`) + React 19 + Tailwind CSS
- **Target Backend/Runtime**: Node.js `v24.21.0` (Verified via `node -v`), PostgreSQL 16 (via Docker `29.7.2`)
- **Dependencies Touched**:
  - `next`: `16.4.6` (New — App Router, Turbopack, `proxy.ts`, `use cache`)
  - `drizzle-orm`: `0.45.4` (New — PostgreSQL schema & transactions)
  - `zod`: `4.6.7` (New — Strict API DTO validation & OpenAPI generation)
  - `lucide-react`, `vitest` (New — Monochromatic icons & automated testing)
- **Anti-Drift Guard**: Active (Zero tolerance for legacy `pages/` router, `getServerSideProps`, or `middleware.ts` — use `proxy.ts` and App Router Server/Client boundaries).

---

## 🛡️ Mandatory Domain Lifecycle Checklists

### ⚙️ Backend & Distributed Systems (`B1–B8 FULL`)
- **B1 (Concurrency & Race Condition Defense)**: PostgreSQL row-level locking (`SELECT ... FOR UPDATE` on `room_types`) inside `db.transaction` when creating bookings or assigning rooms so concurrent checkouts cannot overbook.
- **B2 (Idempotency & Deduplication)**: `X-Idempotency-Key` on booking creation + `webhook_events` deduplication table for payment callbacks.
- **B3 (Failure Modes & Circuit Breakers)**: Fail-closed DB & payment gateway errors (zero synthetic fallbacks); automatic expiry of `PENDING_PAYMENT` holds past 15-minute TTL.
- **B4 (Telemetry & Audit Logging)**: Structured JSON audit trail (`audit_logs`) for check-in/out, room status transitions, folio charges, and payment settlements.
- **B5 (Schema Migration & Rollback Strategy)**: Versioned Drizzle Kit SQL migrations (`drizzle/migrations/`) with `docker-compose.yml` local PostgreSQL reproducibility.
- **B6 (Auth & Entity Access Guard)**: Session/JWT RBAC (`ADMIN`, `FRONT_DESK`, `HOUSEKEEPING`) enforced in `proxy.ts` + route handlers; guest booking lookup requires booking code + email/phone verification (anti-BOLA/IDOR).
- **B7 (API Data Contracts & Validation)**: Strict Zod v4 DTO validation on all inputs; centralized `docs/api_specification.md` + `/api/openapi.json` + `/api-docs` interactive explorer.
- **B8 (Connection Pool & Resource Exhaustion)**: Bounded `pg.Pool` (`max: 10`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 5000`).

### 📱 Mobile & Tactile Frontend (`M1–M8 FULL`)
- **M1 (Offline-First & Cache Synchronization)**: N/A — Online-only Web PMS & Public Booking Engine backed by single-source-of-truth PostgreSQL; `localStorage` strictly limited to UI state (draft search dates/theme), never business entities.
- **M2 (Tactile Merchant Modernism UX)**: Clean hospitality aesthetic following `ui-ux-pro-max` rules: Lucide monochromatic vector icons (zero Unicode emojis), `font-mono` strictly for prices/telemetry, `font-sans` for labels, strict theme cohesion.
- **M3 (Reactive State Management)**: Server Components for initial data + typed Client hooks/actions with explicit state transitions.
- **M4 (Frame Rate Budget & Rendering)**: Lightweight CSS transitions, zero layout thrashing, reserved image aspect ratios (`CLS < 0.1`).
- **M5 (Zero, Empty, & Error Boundary States)**: Explicit Tri-State UI (`Loading` skeleton, `Empty` zero-results state, `Error` banner with retry action) on every data view.
- **M6 (Input Validation & Sanitization)**: Client + Server Zod validation for dates (`checkOut > checkIn`), guest counts, email/phone formats, and monetary amounts (integer minor units / IDR).
- **M7 (Adaptive & Responsive Layout)**: Mobile-first responsive grid for Public Booking Engine; tablet/desktop-optimized Front-Desk Room Board & Folio view.
- **M8 (Local Storage & State Persistence)**: N/A — Auth sessions stored in `HttpOnly` secure cookies; transient search query persisted in URL search params.

---

## 📋 Atomic Implementation Steps (1 Sub-Step = 1 Turn)

- [x] **Step 1: Scaffold Project Root, Universal Contract & PostgreSQL Docker**
  - Initialize Next.js `16.4.6` (`hotel-pms/`) with TypeScript, Tailwind CSS, ESLint, `src/` directory, and install `drizzle-orm`, `pg`, `zod`, `lucide-react`, `vitest`.
  - Create Universal Root Contract: `docs/architecture.md`, `docs/api_specification.md`, `SYSTEM_STATE.md`, `README.md`, `AGENTS.md`, `.env.example`, `.gitignore`, and `docker-compose.yml` (PostgreSQL 16).
  - Verify `npm run build` and Docker PostgreSQL healthcheck.

- [x] **Step 2: Core Database Schema & Seed Data (Drizzle ORM)**
  - Define PostgreSQL tables in `src/db/schema.ts`: `users`, `room_types`, `rooms`, `bookings`, `booking_nights` (or date-range availability), `folios`, `folio_items`, `payments`, `webhook_events`, `audit_logs`.
  - Generate and apply initial Drizzle migration + idempotent seed script (`src/db/seed.ts`) with sample room types (Standard, Deluxe, Suite), rooms (`#101–#305`), and staff accounts.

- [x] **Step 3: Concurrency-Safe Availability & Booking Core Service**
  - Implement `src/services/availability.ts` (calculate per-night available count: `total_rooms - active_holds - maintenance_rooms`, ignoring expired `PENDING_PAYMENT` holds).
  - Implement `src/services/booking.ts` with `SELECT ... FOR UPDATE` transaction locking, `X-Idempotency-Key`, and dual-payment initialization (`ONLINE` 15-min TTL vs `PAY_AT_HOTEL` arrival cutoff).
  - Write Vitest unit/integration tests for concurrent double-booking prevention and TTL expiry.

- [x] **Step 4: Dual-Payment Webhook & Guest Folio Settlement Service**
  - Implement `src/lib/security.ts` (`verifyWebhookSignature` with HMAC-SHA256 + 5-min replay window + `timingSafeEqual`).
  - Implement `src/services/payment.ts` & `src/services/folio.ts` (idempotent webhook processing, manual `CASH`/`EDC`/`QRIS` front-desk settlement, extra folio charges).
  - Write adversarial Vitest tests (forged signature, replay attack, duplicate webhook idempotency).

- [x] **Step 5: Staff Auth (`proxy.ts` RBAC) & API Governance (`/api/openapi.json` + `/api-docs`)**
  - Implement `HttpOnly` cookie session auth + `src/proxy.ts` RBAC guard (`ADMIN`, `FRONT_DESK`, `HOUSEKEEPING`).
  - Implement `src/app/api/openapi.json/route.ts` and `src/app/api-docs/page.tsx` interactive OpenAPI 3.1 console, and sync `docs/api_specification.md`.

- [x] **Step 6: Public Booking & Guest Lookup APIs**
  - Implement `GET /api/availability`, `POST /api/bookings`, `GET /api/bookings/[code]` (verified by email/phone), and `POST /api/webhooks/payment` with strict Zod DTOs.
  - Verify live via `vitest` and `/api-docs`.

- [x] **Step 7: Front-Desk PMS & Housekeeping APIs**
  - Implement `GET /api/pms/rooms`, `PATCH /api/pms/rooms/[id]/status`, `POST /api/pms/bookings/[id]/check-in` (assign exact room number), `POST /api/pms/bookings/[id]/check-out`, `POST /api/pms/folios/[id]/items`, and `POST /api/pms/folios/[id]/settle`.
  - Update `docs/api_specification.md` and `openapi.json`.

- [x] **Step 8: Public Booking Engine UI**
  - Build `/` (Hotel Landing + Date/Guest Availability Search), `/rooms/[slug]` (Room Type Detail), and `/checkout` (Guest Form + Dual Payment Choice: Online Gateway vs Pay at Hotel) + `/booking/[code]` (Confirmation & Status).
  - Enforce Tri-State UI (`Loading`, `Empty`, `Error`), zero emojis, and `font-mono` for prices.

- [x] **Step 9: Internal Staff PMS Dashboard UI**
  - Build `/pms/login`, `/pms` (Front-Desk Today's Arrivals/Departures + Occupancy KPIs), `/pms/rooms` (Housekeeping & Room Status Board), and `/pms/folios/[bookingId]` (Check-in Room Assignment, Extra Charges, Cash/EDC/QRIS Settlement).

- [x] **Step 10: End-to-End Verification, Documentation & Knowledge Sync**
  - Run full `vitest` suite, `npm run build`, and browser/Playwright smoke checks across Public Booking + PMS Check-in/out.
  - Finalize `SYSTEM_STATE.md`, `docs/architecture.md`, and `d:\porto\knowledge-base\`.

---

## ✅ Fail-Closed Self-Audit Checklist
1. Did the prompt match any domain in the Trigger Matrix? **Yes** (`Backend & Distributed Systems` + `Mobile & Tactile Frontend`).
2. What is the active Scope Tier? **Greenfield / Core** (`B1–B8 FULL`, `M1–M8 FULL`).
3. Are all non-pruned checklist items physically present in the plan? **Yes**.
4. Are any skipped items explicitly tagged with `N/A - <Justification>`? **Yes** (`M1`, `M8`).
