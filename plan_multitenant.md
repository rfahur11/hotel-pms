# Implementation Plan: Dynamic Hotel Branding, Theme Presets & Demo Deployment (`hotel-pms`)

> **Scope Tier**: Integration / Feature Extension (Config-Driven Single-Property + Isolated `*.weboz.my.id` Demo Hosting)
> **Operational Mode**: Mode 3 (Cloud / PostgreSQL Web Application)

## 📌 Tech Stack Baseline & Version Lock
- **Primary Runtime/Framework**: Next.js `16.4.6` (Verified via `package.json`) + React `19.3.0` + Tailwind CSS `4.3.3`
- **Target Backend/Runtime**: Node.js `v24.21.0`, PostgreSQL 16, Drizzle ORM `0.45.4`, Zod `4.6.7`
- **Dependencies Touched**: Existing stack only (`next`, `drizzle-orm`, `zod`, `lucide-react`) + `Dockerfile` / `Caddyfile` for multi-demo VPS hosting.
- **Anti-Drift Guard**: Active (App Router, `src/proxy.ts` RBAC, zero hardcoded hotel strings, strict Tri-State UI, zero Unicode emojis).

---

## 🛡️ Mandatory Domain Lifecycle Checklists

### ⚙️ Backend & Distributed Systems (`B1–B6` + `B7–B8` Inherited)
- **B1 (Concurrency & Race Condition Defense)**: Single-row `hotel_settings` upsert (`id = 1`) inside `db.transaction` so concurrent admin saves cannot create duplicate config rows.
- **B2 (Idempotency & Deduplication)**: Idempotent seed/env bootstrap (`HOTEL_NAME`, `HOTEL_THEME`, `HOTEL_TAGLINE`) using `onConflictDoNothing`.
- **B3 (Failure Modes & Circuit Breakers)**: Fail-closed DB reads for `hotel_settings` (returns `500` / error state if DB unreachable; zero silent hardcoded fallback).
- **B4 (Telemetry & Audit Logging)**: Log `HOTEL_SETTINGS_UPDATED` in `audit_logs` with `actorUserId` and changed fields.
- **B5 (Schema Migration & Rollback Strategy)**: Additive Drizzle migration (`0001_*.sql`) adding `hotel_settings` table.
- **B6 (Auth & Entity Access Guard)**: `GET /api/settings` is public (returns safe public brand fields only); `PATCH /api/pms/settings` strictly restricted to `ADMIN` role via `requireStaffRole(['ADMIN'])` and `src/proxy.ts`.
- **B7–B8**: Inherited from core `hotel-pms` (Zod DTO validation + bounded `pg.Pool`).

### 📱 Mobile & Tactile Frontend (`M1–M8` Scoped)
- **M1 (Offline-First & Cache Synchronization)**: N/A — Server-rendered / API-backed settings from PostgreSQL.
- **M2 (Tactile Merchant Modernism UX)**: 3 cohesive theme presets (`classic-stone`, `tropical-resort`, `urban-boutique`) using `lucide-react` icons, `font-mono` for pricing/dates, and strict theme cohesion (never mixing dark cards inside light containers or vice versa).
- **M3–M7**: Reactive theme token injection via CSS variables + Tri-State UI (`Loading`, `Empty`, `Error`) + responsive layouts across mobile and desktop.
- **M8 (Local Storage & State Persistence)**: N/A — Settings persisted in PostgreSQL `hotel_settings`.

---

## 📋 Atomic Implementation Steps (1 Sub-Step = 1 Turn)

- [x] **Step 1: `hotel_settings` Schema, Migration & Env-Driven Seed**
  - Add `hotelSettings` table (`id`, `hotelName`, `tagline`, `address`, `phone`, `email`, `logoUrl`, `heroImageUrl`, `themePreset`, `accentColor`, `arrivalCutoffHour`, `updatedAt`) to `src/db/schema.ts`.
  - Generate & apply Drizzle migration; update `src/db/seed.ts` to read `HOTEL_NAME`, `HOTEL_TAGLINE`, `HOTEL_THEME` env vars with sensible defaults.

- [x] **Step 2: Settings Service & RBAC APIs (`GET /api/settings`, `PATCH /api/pms/settings`)**
  - Create `src/services/settings.ts` (Zod validation for `themePreset`, hex `accentColor`, `arrivalCutoffHour` `0–23`, audit logging).
  - Add `GET /api/settings` (public brand payload), `PATCH /api/pms/settings` (`ADMIN` only), update `src/proxy.ts`, `src/lib/openapi.ts`, and `docs/api_specification.md`.
  - Add Vitest unit tests for settings validation and role guard.

- [x] **Step 3: Theme Presets & Dynamic Public Branding**
  - Create `src/lib/themes.ts` defining 3 distinct visual presets (`classic-stone`, `tropical-resort`, `urban-boutique`) with cohesive surface/text/accent classes.
  - Update `PublicHeader.tsx`, `src/app/page.tsx`, `src/app/checkout/page.tsx`, and `PmsNav.tsx` to render live `hotel_settings` (`hotelName`, `tagline`, `themePreset`, `accentColor`) instead of hardcoded `"Kencana Grand Hotel"`.

- [x] **Step 4: Admin `/pms/settings` UI**
  - Build `src/app/pms/settings/page.tsx` allowing `ADMIN` staff to edit hotel profile, choose theme preset with live preview, and save via `PATCH /api/pms/settings`.
  - Add Settings link in `PmsNav.tsx` and update `booking.ts` to use `hotel_settings.arrivalCutoffHour`.

- [x] **Step 5: Standalone `Dockerfile` & `*.weboz.my.id` Demo Deployment Kit**
  - Add production `Dockerfile` (Next.js `output: 'standalone'`), `deploy/Caddyfile.example` (subdomain routing for `hotel-a.weboz.my.id`, `hotel-b.weboz.my.id`), and `deploy/README.md` with 1-command demo spin-up runbook.
  - Run `npm test`, `npm run lint`, `npm run build`, and sync `SYSTEM_STATE.md`.

---

## ✅ Fail-Closed Self-Audit Checklist
1. Did the prompt match any domain in the Trigger Matrix? **Yes** (`Backend & Distributed Systems` + `Mobile & Tactile Frontend`).
2. What is the active Scope Tier? **Integration / Feature Extension**.
3. Are all non-pruned checklist items physically present in the plan? **Yes**.
4. Are any skipped items explicitly tagged with `N/A - <Justification>`? **Yes** (`M1`, `M8`).
