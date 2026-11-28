# API Specification (`hotel-pms`)

> Single Source of Truth for all active HTTP/REST endpoints. Interactive OpenAPI 3.1 explorer available at `/api-docs` (`/api/openapi.json`).

## Endpoint Registry (15 Routes)

### Public Booking, Availability & Webhooks
| Method & Route | Auth Scope | Primary Purpose | Input (Params / Body) | Output (Success / Error) |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/availability` | Public | Search available room types by date range | `?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&guests=2` | `200 OK`: `{ roomTypes }` / `400 Bad Request` |
| `POST /api/bookings` | Public (Idempotent) | Create reservation (`ONLINE` or `PAY_AT_HOTEL`) | `{ roomTypeId, checkInDate, checkOutDate, guestsCount, guestName, guestEmail, guestPhone, paymentMethod, idempotencyKey }` | `201 Created` (or `200` replay) / `409 Conflict` |
| `GET /api/bookings/[code]` | Guest (Code + Contact) | Retrieve booking & folio summary | `?contact=email_or_phone` | `200 OK`: `{ booking, folio, payments }` / `403`, `404` |
| `POST /api/webhooks/payment` | HMAC-SHA256 | Process payment gateway callback | Raw JSON + `x-signature`, `x-timestamp` | `200 OK`: `{ received: true }` / `401` |
| `GET /api/openapi.json` | Public | OpenAPI 3.1.0 specification | None | `200 OK` |

### Staff PMS & Housekeeping
| Method & Route | Auth Scope | Primary Purpose | Input (Params / Body) | Output (Success / Error) |
| :--- | :--- | :--- | :--- | :--- |
| `POST /api/pms/auth/login` | Public | Staff session login (`HttpOnly` cookie) | `{ email, password }` | `200 OK` / `401` |
| `POST /api/pms/auth/logout` | Staff Session | Clear session cookie | None | `200 OK` |
| `GET /api/pms/bookings` | `ADMIN`, `FRONT_DESK` | List reservations & folio balances | None | `200 OK`: `{ bookings }` / `401`, `403` |
| `GET /api/pms/bookings/[id]` | `ADMIN`, `FRONT_DESK` | Booking detail, eligible `CLEAN` rooms & folio | Path `id` | `200 OK` / `404` |
| `POST /api/pms/bookings/[id]/check-in` | `ADMIN`, `FRONT_DESK` | Assign `CLEAN` room & check in guest | `{ roomId }` | `200 OK` / `409 Conflict` |
| `POST /api/pms/bookings/[id]/check-out` | `ADMIN`, `FRONT_DESK` | Check out guest (requires 0 balance) & set room `DIRTY` | `{}` | `200 OK` / `409 Conflict` |
| `GET /api/pms/rooms` | `ADMIN`, `FRONT_DESK`, `HOUSEKEEPING` | List rooms & housekeeping statuses | `?status=DIRTY` | `200 OK`: `{ rooms }` |
| `PATCH /api/pms/rooms/[id]/status` | `ADMIN`, `FRONT_DESK`, `HOUSEKEEPING` | Update room status | `{ status }` | `200 OK` / `400` |
| `POST /api/pms/folios/[id]/items` | `ADMIN`, `FRONT_DESK` | Add extra charge to guest folio | `{ description, amountCents }` | `201 Created` |
| `POST /api/pms/folios/[id]/settle` | `ADMIN`, `FRONT_DESK` | Settle folio balance (`CASH`, `EDC`, `QRIS`) | `{ method, amountCents, externalRef? }` | `200 OK` / `400` |

## Dual-Payment Booking & Webhook Sequence

```mermaid
sequenceDiagram
    participant Guest
    participant API as Next.js API
    participant DB as PostgreSQL
    participant PGW as Payment Gateway

    Guest->>API: POST /api/bookings (idempotencyKey)
    API->>DB: BEGIN + SELECT room_types FOR UPDATE
    alt ONLINE
        DB-->>API: Insert PENDING_PAYMENT (15m TTL) + Folio
        API-->>Guest: 201 Created (bookingCode)
        PGW->>API: POST /api/webhooks/payment (x-signature, x-timestamp)
        API->>API: Verify HMAC-SHA256 & 5m Replay Window
        API->>DB: Deduplicate webhook_events + Settle Folio + CONFIRMED
    else PAY_AT_HOTEL
        DB-->>API: Insert CONFIRMED (18:00 arrival cutoff) + Folio
        API-->>Guest: 201 Created (bookingCode)
    end
```
