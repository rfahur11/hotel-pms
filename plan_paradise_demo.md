# Implementation Plan: Hotel Paradise Sidareja Demo Website (`hotel-pms`)

> **Scope Tier**: UI / Feature Extension (Bespoke Demo Storefront for Hotel Paradise Sidareja)
> **Target Demo Domain**: `paradise.weboz.my.id` (powered by `hotel-pms`)

## 📌 Tech Stack Baseline & Version Lock
- **Primary Runtime/Framework**: Next.js `16.4.6` (Verified via `package.json`) + React `19.3.0` + Tailwind CSS `4.3.3`
- **Target Backend/Runtime**: Node.js `v24.21.0`, PostgreSQL 16, Drizzle ORM `0.45.4`, Zod `4.6.7`
- **Dependencies Touched**: Existing stack (`next`, `drizzle-orm`, `lucide-react`) + local static images in `public/images/paradise/`.
- **Anti-Drift Guard**: Active (App Router, `next/image` or local static assets, zero Unicode emojis, `font-mono` strictly for prices/dates/telemetry, strict Tri-State UI).

---

## 🛡️ Verified Property Facts (Hotel Paradise Sidareja)
- **Name**: Hotel Paradise Sidareja
- **Address**: Jl. Jenderal Ahmad Yani No. 63, Sidareja, Kabupaten Cilacap, Jawa Tengah 53261
- **Phone / WhatsApp**: `+62 813-9534-3349`
- **Social / Listing**: Instagram `@paradise_sidareja`, Google Travel listing
- **Key Highlights**: Strategic Sidareja town center (near Alun-Alun & market), spacious direct-access parking, **Aula / Ballroom** for weddings & reunions, AC & VIP room tiers.

---

## 🛡️ Mandatory Domain Lifecycle Checklists

### ⚙️ Backend & Distributed Systems (`B1–B8`)
- **B1–B4, B6–B8**: Inherited from core `hotel-pms` (`SELECT ... FOR UPDATE`, `idempotencyKey`, HMAC webhooks, `src/proxy.ts` RBAC).
- **B5 (Seed & Data)**: Dedicated `src/db/seed-paradise.ts` (`npm run db:seed:paradise`) updating `hotel_settings` and seeding Hotel Paradise room types (`Standard Fan`, `Superior AC`, `Deluxe King`, `VIP Suite`) without breaking existing schema.

### 📱 Mobile & Tactile Frontend (`M1–M8`)
- **M1 (Offline-First)**: N/A — Live PostgreSQL-backed booking engine.
- **M2 (Tactile Hospitality UX)**: Editorial hero with custom local photography, crisp room cards, facilities/ballroom showcase, and monochromatic `lucide-react` icons (zero Unicode emojis).
- **M3–M4**: Server/Client split with reserved image aspect ratios (`CLS < 0.1`).
- **M5 (Tri-State UI)**: Explicit `Loading`, `Empty`, and `Error` (with retry) states on live room availability.
- **M6–M7**: Mobile-first responsive layout across search bar, room grid, ballroom section, and footer.
- **M8 (Local Storage)**: N/A — Persisted in PostgreSQL `hotel_settings`.

---

## 📋 Atomic Implementation Steps (1 Sub-Step = 1 Turn)

- [x] **Step 1: Hotel Paradise Sidareja Seed Script (`src/db/seed-paradise.ts`)**
  - Create `src/db/seed-paradise.ts` and `"db:seed:paradise"` script in `package.json`.
  - Seed `hotel_settings` (`id: 1`) with Hotel Paradise Sidareja's real address, phone (`+62 813-9534-3349`), tagline, and `tropical-resort` theme, plus 4 realistic room tiers (`Standard Fan`, `Superior AC`, `Deluxe King`, `VIP Suite`) and physical rooms `#101–#302`.

- [x] **Step 2: Custom Visual Assets & Editorial Hero / Facilities Sections (`src/app/page.tsx`)**
  - Generate 3 cohesive hospitality images in `public/images/paradise/` (`hero.png`, `room-suite.png`, `ballroom.png`) via `image-generator`.
  - Upgrade `src/app/page.tsx` with an editorial Hero banner, live Availability Search & Room Grid, **Facilities & Ballroom Showcase** (Park-in-front parking, Aula/Ballroom, 24h Reception), and **Location & Contact Footer** (address, phone, Instagram `@paradise_sidareja`).

- [x] **Step 3: Interactive Ballroom & Group Event Inquiry CTA**
  - Add an interactive Ballroom / Event Inquiry modal or drawer (`src/components/BallroomInquiryModal.tsx`) allowing visitors to select event type (Wedding, Reunion, Meeting), date, and guest count, generating a direct pre-filled WhatsApp inquiry to `+62 813-9534-3349`.

- [x] **Step 4: Live Seed, Verification & Visual Inspection**
  - Run `npm run db:seed:paradise`, `npm test`, `npm run lint`, and `npm run build`.
  - Verify live `/` and `/pms` rendering against PostgreSQL.

---

## ✅ Fail-Closed Self-Audit Checklist
1. Did the prompt match any domain in the Trigger Matrix? **Yes** (`Mobile & Tactile Frontend` + `Backend`).
2. What is the active Scope Tier? **UI / Feature Extension**.
3. Are all non-pruned checklist items physically present in the plan? **Yes**.
4. Are any skipped items explicitly tagged with `N/A - <Justification>`? **Yes** (`M1`, `M8`).
