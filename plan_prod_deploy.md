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

- [x] Sub-Step 4: Deploy to Netlify & Bind `hotel-paradise.weboz.*` Subdomain
  - Created & linked Netlify site `hotel-paradise-weboz` (`fee6bd28-d4b1-44ae-ad65-65c2c7020250`) to `github.com/rfahur11/hotel-pms` (`main`).
  - Configured production env vars in Netlify (`DATABASE_URL`, `AUTH_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL`, Neon Auth/Realtime/S3 keys).
  - Enabled `@netlify/plugin-nextjs` in `netlify.toml` and deployed via Netlify Linux CI (`75c17c0`).
  - Bound custom domain `hotel-paradise.weboz.my.id` in Netlify Managed DNS (`weboz.my.id`) with automatic SSL.

- [x] Sub-Step 5: Post-Deploy Production Verification
  - Verified live HTTPS endpoints on `https://hotel-paradise.weboz.my.id`: `/`, `/rooms`, `/ballroom`, `/pms/login`, `/api/sync/pulse`, `/api/auth/get-session`, `/api/neon/health` all returning `200 OK`.
