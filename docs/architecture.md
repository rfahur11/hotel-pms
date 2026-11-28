# Architecture: Hotel PMS & Public Booking Engine (`hotel-pms`)

## Overview
Hybrid single-property Hotel Web System combining a **Public Booking Engine** and an **Internal PMS (Property Management System)** backed by PostgreSQL 16 and Drizzle ORM 0.45.4.

## System Architecture

```mermaid
flowchart LR
    Guest[Public Guest] -->|Search, Checkout & Lookup| NextApp[Next.js 16 App Router]
    Staff[Front Desk / Housekeeping / Admin] -->|RBAC via src/proxy.ts| NextApp
    PGW[Payment Gateway] -->|HMAC-SHA256 Webhook| NextApp
    NextApp -->|Drizzle ORM + SELECT FOR UPDATE| PG[(PostgreSQL 16)]
```

## Component & Code Map
| Layer | Path | Responsibility |
| :--- | :--- | :--- |
| Plan & State | `plan_hotel_pms.md`, `SYSTEM_STATE.md` | Sprint plan & live implementation status |
| DB Engine & Schema | `src/db/index.ts`, `src/db/schema.ts`, `src/db/seed.ts` | Bounded `pg.Pool`, 9 tables, idempotent seed |
| Security & Auth | `src/lib/security.ts`, `src/lib/auth.ts`, `src/proxy.ts` | HMAC webhook guard, scrypt auth, Next.js 16 `proxy.ts` RBAC |
| Domain Services | `src/services/availability.ts`, `booking.ts`, `payment.ts`, `folio.ts`, `pms.ts` | Locking, TTL holds, idempotent webhooks, folio ledger |
| Public UI | `src/app/page.tsx`, `checkout/page.tsx`, `booking/[code]/page.tsx` | Availability search, dual-payment checkout, guest lookup |
| Staff PMS UI | `src/app/pms/page.tsx`, `rooms/page.tsx`, `folios/[bookingId]/page.tsx` | Front desk dashboard, room board, folio settlement |
| API Explorer | `src/app/api/openapi.json/route.ts`, `src/app/api-docs/page.tsx` | OpenAPI 3.1 spec & live "Try It Out" console |

## Failure Modes & Mitigations
- **Double-Booking Race**: Mitigated via `SELECT ... FOR UPDATE` on `room_types` inside `db.transaction`.
- **Unpaid Hold Exhaustion**: `PENDING_PAYMENT` bookings expire after 15 minutes (`expires_at`).
- **Webhook Replay / Spoofing**: Mitigated via HMAC-SHA256 + 5-minute replay window + `webhook_events` deduplication.
- **BOLA / IDOR**: Guest lookup requires matching email or phone; Staff PMS routes enforce role checks in `src/proxy.ts` and `requireStaffRole`.
