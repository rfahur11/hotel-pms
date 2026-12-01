# Staff PMS Username Auth & Account Management Plan

- [x] Sub-Step 1: Database Schema (`username`, `isActive`, optional `email`), Idempotent Seeds & Username-based Login API
  - Update `users` table in `src/db/schema.ts` with `username` (`notNull().unique()`), optional `email`, and `isActive` (`notNull().default(true)`).
  - Add shared `hashPassword` helper in `src/lib/auth.ts` and support `username` in `SessionPayload`.
  - Update `src/db/seed.ts` & `src/db/seed-paradise.ts` with clean operational usernames (`admin`, `frontdesk`, `housekeeping`).
  - Update `src/app/api/pms/auth/login/route.ts` to normalize identifier (`trim().toLowerCase()`), match `username` or fallback `email`, and enforce `isActive`.
  - Backfill & push schema to Neon Postgres + run `npm run db:seed:paradise` + update `tests/auth-rbac.test.ts`.

- [x] Sub-Step 2: Redesign & Localize Staff Sign-In Card (`/pms/login`)
  - Replace Email field with `Username` (`type="text"`, `autoCapitalize="none"`, `autoCorrect="off"`, placeholder `cth. frontdesk` / `e.g. frontdesk`).
  - Localize all card copy for `ID` / `EN` via `src/lib/i18n.tsx`.

- [x] Sub-Step 3: Staff Account Management in `/pms/settings` (`ADMIN` CRUD)
  - Add `/api/pms/users` & `/api/pms/users/[id]` (`ADMIN` only: list, create, reset password, toggle `isActive`).
  - Add "Akun Staf / Staff Accounts" management UI section in `/pms/settings`.
