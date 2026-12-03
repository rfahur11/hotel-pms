# Verified Room Reviews ("Penilaian Tamu Terverifikasi") Plan

- [x] Sub-Step 1: Extend Drizzle Schema (`guestReviews`) & Seed Verified Room Reviews
  - Extend `reviewSourceEnum` (`'GOOGLE' | 'DIRECT' | 'DIRECT_STAY'`) and `guestReviews` in `src/db/schema.ts` with `roomTypeId`, `bookingId` (unique FK to `bookings`), and `isApproved` (plus `(roomTypeId, isApproved)` index).
  - Seed 3 verified sample reviews linked to `standard-queen`, `deluxe-king`, and `executive-suite` in `src/db/seed-paradise.ts` idempotently.
  - Push schema with `npx drizzle-kit push --force` and verify `npx tsc --noEmit`.

- [x] Sub-Step 2: Verified Guest Review Submission in `/booking/[code]` (Cek Pesanan)
  - Return `hasReview` and `roomType.id` from `/api/bookings/[code]` and add `POST /api/reviews` for verified `CHECKED_OUT` guests (`isApproved: false`, `source: 'DIRECT_STAY'`, 1 review per `bookingId`).
  - Render **"Bagikan Pengalaman Menginap Anda / Share Your Stay Experience"** card in `src/app/booking/[code]/page.tsx` when `status === 'CHECKED_OUT' && !hasReview`.

- [x] Sub-Step 3: Room Detail Page Display (`/rooms/[slug]`) & `/pms/settings` Moderation
  - Query approved `guestReviews` matching `roomTypeId` on `/rooms/[slug]` (`RoomDetailClient.tsx` + `page.tsx`), showing average rating, verified stay/Google badge, guest name, stay date, and comment while keeping the Google Maps header link.
  - Add 1-click Approve/Hide and RoomType assignment (`All Rooms` or specific `RoomType`) in `GoogleReviewsSettingsSection.tsx` + `src/services/reviews.ts` + `revalidatePublicHotelData()`.
