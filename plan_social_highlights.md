# Implementation Plan: PMS-Managed Social Video Highlights (`hotel-pms`)

> **Scope Tier**: Integration / Feature Extension (Option B: Curated Official Embeds)
> **Target**: Highlight Instagram Reels, TikTok, and YouTube Shorts on `/` managed from `/pms/social`

## 📌 Tech Stack Baseline & Version Lock
- **Primary Runtime/Framework**: Next.js `16.4.6` + React `19.3.0` + Tailwind CSS `4.3.3`
- **Target Backend/Runtime**: Node.js `v24.21.0`, PostgreSQL 16, Drizzle ORM `0.45.4`, Zod `4.6.7`
- **Anti-Drift Guard**: Active (Strict HTTPS domain allowlist for embeds to prevent XSS/SSRF; zero unofficial scraping).

---

## 📋 Atomic Implementation Steps (1 Sub-Step = 1 Turn)

- [x] **Step 1: `social_highlights` Schema, Migration, Embed Parser & Unit Tests**
  - Add `socialPlatformEnum` and `socialHighlights` table to `src/db/schema.ts`.
  - Create `src/services/social.ts` with `buildOfficialEmbedUrl` (strict allowlist for `instagram.com`, `tiktok.com`, `youtube.com`, `youtu.be`), CRUD functions, and `audit_logs`.
  - Generate Drizzle migration and write `tests/social-highlights.test.ts`.

- [x] **Step 2: Social Highlights APIs & RBAC (`GET /api/social-highlights`, `POST/DELETE /api/pms/social-highlights`)**
  - Add public `GET /api/social-highlights` and admin `POST`/`DELETE` endpoints with `ADMIN`/`FRONT_DESK` RBAC in `src/proxy.ts`.
  - Update `src/lib/openapi.ts` and `docs/api_specification.md`.

- [x] **Step 3: Public Video Highlight Carousel & `/pms/social` Manager UI**
  - Add **Social Reels & Video Highlights** section to `src/app/page.tsx` with interactive video embed modal/player and `@paradise_sidareja` link.
  - Build `src/app/pms/social/page.tsx` + link in `PmsNav.tsx` for adding/removing Reel/video URLs.
  - Run `npm test`, `npm run lint`, and `npm run build`.
