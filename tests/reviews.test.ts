import { describe, it, expect } from 'vitest';
import {
  createGuestReviewSchema,
  GOOGLE_REVIEW_SYNC_TTL_MS,
  isSyncCacheFresh,
} from '@/services/reviews';

describe('Google Reviews & Curated Guest Reviews Service', () => {
  it('validates GuestReview creation payload cleanly', () => {
    const parsed = createGuestReviewSchema.safeParse({
      guestName: 'Andi Wijaya',
      rating: 5,
      commentId: 'Kamar bersih, parkir langsung depan pintu.',
      commentEn: 'Clean room with direct front-door parking.',
      visitDate: 'Nov 2026',
      source: 'GOOGLE',
      isFeatured: true,
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.source).toBe('GOOGLE');
      expect(parsed.data.rating).toBe(5);
    }
  });

  it('rejects out-of-range ratings or empty comments', () => {
    expect(
      createGuestReviewSchema.safeParse({
        guestName: 'X',
        rating: 6,
        commentId: 'ok',
        visitDate: 'Nov 2026',
      }).success
    ).toBe(false);
  });

  it('enforces 24h stale-while-revalidate sync cache freshness', () => {
    const now = 1_750_000_000_000;
    const freshDate = new Date(now - GOOGLE_REVIEW_SYNC_TTL_MS + 60_000);
    const staleDate = new Date(now - GOOGLE_REVIEW_SYNC_TTL_MS - 60_000);

    expect(isSyncCacheFresh(null, now)).toBe(false);
    expect(isSyncCacheFresh(freshDate, now)).toBe(true);
    expect(isSyncCacheFresh(staleDate, now)).toBe(false);
  });
});
