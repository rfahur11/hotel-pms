# Google Reviews Integration Plan (`performance-architect` Compliant)

- [x] Sub-Step 1: Schema, 24h Cached Sync Service & APIs
  - Extend `hotelSettings` in `src/db/schema.ts` with `googlePlaceId`, `googleReviewUrl`, `googleRating`, `googleTotalReviews`, `cachedGoogleReviews`, `lastSyncedAt`.
  - Add `guestReviews` table (`guestName`, `rating`, `commentId`, `commentEn`, `visitDate`, `source`: `'GOOGLE' | 'DIRECT'`, `isFeatured`, `createdAt`) with `index('guest_reviews_featured_idx')`.
  - Create `src/services/reviews.ts` (Zod schemas, `getPublicReviewsSummary`, `syncGoogleReviews` calling Google Places API v1 with 24h cache, `listGuestReviews`, `createGuestReview`, `updateGuestReview`, `deleteGuestReview`).
  - Create `POST /api/reviews/sync`, `GET /api/reviews`, `GET/POST /api/pms/reviews`, `PATCH/DELETE /api/pms/reviews/[id]`.
  - Extend `src/services/settings.ts` & `src/app/pms/settings` support for `googlePlaceId` & `googleReviewUrl`.
  - Push schema to Neon Postgres, seed initial Paradise Sidareja curated reviews, and add unit tests in `tests/reviews.test.ts`.

- [x] Sub-Step 2: `/pms/settings` Google Reviews Config & Curated Review Manager
  - Add `GoogleReviewsSettingsSection` in `/pms/settings` with `googlePlaceId`, `googleReviewUrl`, manual **"Sinkronkan Sekarang / Sync Now"** button, and curated `GuestReview` CRUD.

- [x] Sub-Step 3: Public Reviews Showcase & Post-Checkout WA Review CTA
  - Render luxury editorial Google Reviews section on homepage (server-rendered/cached, zero third-party scripts, verified Google badge, overall rating summary, direct `googleReviewUrl` CTA).
  - Add 1-click **"Minta Ulasan Google (WA)"** action button on `CHECKED_OUT` reservations in `/pms` (Front Desk).
