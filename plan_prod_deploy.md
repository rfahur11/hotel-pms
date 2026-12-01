# Production Deployment Plan: Netlify + `hotel-paradise.weboz.my.id`

Target: Deploy `hotel-pms` (`rfahur11/hotel-pms`, branch `main`) to **Netlify** using `@netlify/plugin-nextjs` (Next.js Runtime v5) with custom subdomain `hotel-paradise.weboz.my.id` (or `hotel-paradise.weboz.*`).

## Execution Checklist

- [x] Sub-Step 1: Configure Netlify Build & Runtime (`netlify.toml`, `.gitignore`, `next.config.ts`)
  - Add `netlify.toml` with schema, `command = "npm run build"`, and `publish = ".next"`.
  - Add `.netlify` to `.gitignore` so `.netlify/state.json` is never committed.
  - Ensure `next.config.ts` supports Netlify Image CDN / `remotePatterns` cleanly.

- [x] Sub-Step 2: Migrate File Uploads to `@netlify/blobs` (Serverless-Safe Storage)
  - Install `@netlify/blobs`.
  - Update `src/app/api/pms/upload/route.ts` and `src/app/api/upload/social/route.ts` to persist uploaded room/ballroom/social images in Netlify Blobs (`getStore('hotel-uploads')`) in Netlify runtime (and local `public/uploads` in local dev).
  - Add `src/app/api/uploads/[...key]/route.ts` to serve stored blobs with immutable cache headers.
  - Verify with `npm test`, `npm run lint`, and `npm run build`.

- [x] Sub-Step 3: Provision Production PostgreSQL, Secrets & Run Migrations/Seed
  - Linked Neon project `green-dawn-78149807` (`production`), ran `neon deploy`, and pulled env vars.
  - Configured SSL pool in `src/db/index.ts`, generated 32-byte `AUTH_SECRET`, `PAYMENT_WEBHOOK_SECRET`, and `NEON_AUTH_COOKIE_SECRET`.
  - Ran `npx drizzle-kit push --force` and `npm run db:seed:paradise` against Neon `neondb`.
  - Wired Neon Auth (`/api/auth/[...path]`), Object Storage (`uploads` bucket fallback), and `/api/neon/health`.

- [ ] Sub-Step 4: Deploy to Netlify & Bind `hotel-paradise.weboz.*` Subdomain
  - Link GitHub repo `rfahur11/hotel-pms` (`main`) or deploy via `netlify-cli` (`netlify deploy --prod`).
  - Configure production env vars in Netlify (`DATABASE_URL`, `AUTH_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL`).
  - Add custom domain `hotel-paradise.weboz.my.id` in Netlify and point DNS `CNAME` record (`hotel-paradise` -> `<site>.netlify.app`) + SSL provisioning.

- [ ] Sub-Step 5: Post-Deploy Production Verification
  - Verify live HTTPS URL, `/api/sync/pulse` (`200 OK`, `no-store`), `/rooms`, `/ballroom`, `/pms/login`, image upload via Blobs, and live booking delta-sync.
