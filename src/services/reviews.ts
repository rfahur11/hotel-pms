import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import {
  auditLogs,
  bookings,
  guestReviews,
  hotelSettings,
  type CachedGoogleReview,
} from '@/db/schema';
import { cachedPublicQuery } from '@/lib/cache';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@/lib/errors';

export const GOOGLE_REVIEW_SYNC_TTL_MS = 24 * 60 * 60 * 1000;

export const submitVerifiedStayReviewSchema = z.object({
  bookingCode: z.string().trim().min(3).max(40),
  contact: z.string().trim().min(3).max(160),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(4, 'Review comment must be at least 4 characters.').max(600),
});

function formatVisitMonth(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export async function submitVerifiedStayReview(rawInput: unknown) {
  const parsed = submitVerifiedStayReviewSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const { bookingCode, contact, rating, comment } = parsed.data;

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.bookingCode, bookingCode));

  if (!booking) {
    throw new NotFoundError(`Booking ${bookingCode} not found.`);
  }

  const emailMatches = booking.guestEmail.toLowerCase() === contact.toLowerCase();
  const phoneMatches = booking.guestPhone === contact;
  if (!emailMatches && !phoneMatches) {
    throw new ForbiddenError('Contact does not match booking record.');
  }

  if (booking.status !== 'CHECKED_OUT') {
    throw new ValidationError('Reviews can only be submitted after check-out.');
  }

  const [existing] = await db
    .select({ id: guestReviews.id })
    .from(guestReviews)
    .where(eq(guestReviews.bookingId, booking.id));

  if (existing) {
    throw new ConflictError('A review has already been submitted for this stay.');
  }

  const [created] = await db
    .insert(guestReviews)
    .values({
      roomTypeId: booking.roomTypeId,
      bookingId: booking.id,
      guestName: booking.guestName,
      rating,
      commentId: comment,
      commentEn: comment,
      visitDate: formatVisitMonth(booking.checkOutDate),
      source: 'DIRECT_STAY',
      isApproved: false,
      isFeatured: false,
    })
    .returning();

  return created;
}

export const createGuestReviewSchema = z.object({
  roomTypeId: z.coerce.number().int().positive().nullable().optional(),
  guestName: z.string().trim().min(2).max(120),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  commentId: z.string().trim().min(4).max(600),
  commentEn: z.string().trim().max(600).default(''),
  visitDate: z.string().trim().min(2).max(40),
  source: z.enum(['GOOGLE', 'DIRECT', 'DIRECT_STAY']).default('DIRECT'),
  isApproved: z.boolean().default(true),
  isFeatured: z.boolean().default(true),
});

export const updateGuestReviewSchema = createGuestReviewSchema.partial();

export const updateGoogleConfigSchema = z.object({
  googlePlaceId: z.string().trim().max(160).default(''),
  googleReviewUrl: z
    .string()
    .trim()
    .url('Google Review URL must be valid.')
    .max(500)
    .or(z.literal(''))
    .default(''),
  googleRating: z.coerce.number().min(1).max(5).optional(),
  googleTotalReviews: z.coerce.number().int().min(0).optional(),
});

export interface PublicReviewsSummary {
  googlePlaceId: string;
  googleReviewUrl: string;
  googleRating: number;
  googleTotalReviews: number;
  lastSyncedAt: string | null;
  cachedGoogleReviews: CachedGoogleReview[];
  curatedReviews: Array<{
    id: number;
    guestName: string;
    rating: number;
    commentId: string;
    commentEn: string;
    visitDate: string;
    source: 'GOOGLE' | 'DIRECT' | 'DIRECT_STAY';
  }>;
}

const getPublicReviewsSummaryCached = cachedPublicQuery(
  ['public-reviews-summary'],
  async (): Promise<PublicReviewsSummary> => {
    const [[settingsRow], curated] = await Promise.all([
      db
        .select({
          googlePlaceId: hotelSettings.googlePlaceId,
          googleReviewUrl: hotelSettings.googleReviewUrl,
          googleRating: hotelSettings.googleRating,
          googleTotalReviews: hotelSettings.googleTotalReviews,
          cachedGoogleReviews: hotelSettings.cachedGoogleReviews,
          lastSyncedAt: hotelSettings.lastSyncedAt,
        })
        .from(hotelSettings)
        .where(eq(hotelSettings.id, 1)),
      db
        .select({
          id: guestReviews.id,
          guestName: guestReviews.guestName,
          rating: guestReviews.rating,
          commentId: guestReviews.commentId,
          commentEn: guestReviews.commentEn,
          visitDate: guestReviews.visitDate,
          source: guestReviews.source,
        })
        .from(guestReviews)
        .where(
          and(
            eq(guestReviews.isFeatured, true),
            eq(guestReviews.isApproved, true)
          )
        )
        .orderBy(desc(guestReviews.id))
        .limit(9),
    ]);

    return {
      googlePlaceId: settingsRow?.googlePlaceId ?? '',
      googleReviewUrl: settingsRow?.googleReviewUrl ?? '',
      googleRating: settingsRow?.googleRating ?? 4.8,
      googleTotalReviews: settingsRow?.googleTotalReviews ?? curated.length,
      lastSyncedAt: settingsRow?.lastSyncedAt
        ? settingsRow.lastSyncedAt.toISOString()
        : null,
      cachedGoogleReviews: settingsRow?.cachedGoogleReviews ?? [],
      curatedReviews: curated,
    };
  }
);

export async function getPublicReviewsSummary(): Promise<PublicReviewsSummary> {
  return getPublicReviewsSummaryCached();
}

export function isSyncCacheFresh(
  lastSyncedAt: Date | null,
  nowMs: number = Date.now()
): boolean {
  if (!lastSyncedAt) return false;
  return nowMs - lastSyncedAt.getTime() < GOOGLE_REVIEW_SYNC_TTL_MS;
}

interface GooglePlacesV1Response {
  rating?: number;
  userRatingCount?: number;
  reviews?: Array<{
    rating?: number;
    relativePublishTimeDescription?: string;
    publishTime?: string;
    text?: { text?: string };
    originalText?: { text?: string };
    authorAttribution?: {
      displayName?: string;
      photoUri?: string;
    };
  }>;
}

export async function syncGoogleReviews(options: {
  force?: boolean;
  actorUserId?: number;
}): Promise<{
  synced: boolean;
  reason: 'SYNCED' | 'CACHE_FRESH' | 'MISSING_CONFIG';
  googleRating: number;
  googleTotalReviews: number;
  lastSyncedAt: string | null;
  reviewsCount: number;
}> {
  const [settingsRow] = await db
    .select({
      googlePlaceId: hotelSettings.googlePlaceId,
      googleRating: hotelSettings.googleRating,
      googleTotalReviews: hotelSettings.googleTotalReviews,
      cachedGoogleReviews: hotelSettings.cachedGoogleReviews,
      lastSyncedAt: hotelSettings.lastSyncedAt,
    })
    .from(hotelSettings)
    .where(eq(hotelSettings.id, 1));

  if (!settingsRow) {
    throw new NotFoundError('Hotel settings not initialized.');
  }

  if (!options.force && isSyncCacheFresh(settingsRow.lastSyncedAt)) {
    return {
      synced: false,
      reason: 'CACHE_FRESH',
      googleRating: settingsRow.googleRating,
      googleTotalReviews: settingsRow.googleTotalReviews,
      lastSyncedAt: settingsRow.lastSyncedAt?.toISOString() ?? null,
      reviewsCount: settingsRow.cachedGoogleReviews.length,
    };
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const placeId = settingsRow.googlePlaceId.trim();

  if (!apiKey || !placeId) {
    return {
      synced: false,
      reason: 'MISSING_CONFIG',
      googleRating: settingsRow.googleRating,
      googleTotalReviews: settingsRow.googleTotalReviews,
      lastSyncedAt: settingsRow.lastSyncedAt?.toISOString() ?? null,
      reviewsCount: settingsRow.cachedGoogleReviews.length,
    };
  }

  const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'rating,userRatingCount,reviews',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `Google Places API error (${response.status}): ${errText.slice(0, 200)}`
    );
  }

  const data = (await response.json()) as GooglePlacesV1Response;
  const mappedReviews: CachedGoogleReview[] = (data.reviews ?? [])
    .slice(0, 5)
    .map((r) => ({
      authorName: r.authorAttribution?.displayName?.trim() || 'Google Guest',
      rating: typeof r.rating === 'number' ? r.rating : 5,
      text: (r.text?.text ?? r.originalText?.text ?? '').trim(),
      relativeTimeDescription: r.relativePublishTimeDescription ?? '',
      publishTime: r.publishTime ?? '',
      authorPhotoUrl: r.authorAttribution?.photoUri,
    }))
    .filter((r) => r.text.length > 0);

  const now = new Date();
  const nextRating =
    typeof data.rating === 'number' ? data.rating : settingsRow.googleRating;
  const nextTotal =
    typeof data.userRatingCount === 'number'
      ? data.userRatingCount
      : settingsRow.googleTotalReviews;

  await db
    .update(hotelSettings)
    .set({
      googleRating: nextRating,
      googleTotalReviews: nextTotal,
      cachedGoogleReviews: mappedReviews,
      lastSyncedAt: now,
      updatedAt: now,
    })
    .where(eq(hotelSettings.id, 1));

  if (options.actorUserId) {
    await db.insert(auditLogs).values({
      actorUserId: options.actorUserId,
      action: 'GOOGLE_REVIEWS_SYNCED',
      entityType: 'hotel_settings',
      entityId: '1',
      metadata: {
        googleRating: nextRating,
        googleTotalReviews: nextTotal,
        reviewsCount: mappedReviews.length,
      },
    });
  }

  return {
    synced: true,
    reason: 'SYNCED',
    googleRating: nextRating,
    googleTotalReviews: nextTotal,
    lastSyncedAt: now.toISOString(),
    reviewsCount: mappedReviews.length,
  };
}

export async function listGuestReviews() {
  return db
    .select({
      id: guestReviews.id,
      roomTypeId: guestReviews.roomTypeId,
      bookingId: guestReviews.bookingId,
      guestName: guestReviews.guestName,
      rating: guestReviews.rating,
      commentId: guestReviews.commentId,
      commentEn: guestReviews.commentEn,
      visitDate: guestReviews.visitDate,
      source: guestReviews.source,
      isApproved: guestReviews.isApproved,
      isFeatured: guestReviews.isFeatured,
      createdAt: guestReviews.createdAt,
    })
    .from(guestReviews)
    .orderBy(desc(guestReviews.id));
}

export async function createGuestReview(
  rawInput: unknown,
  actorUserId: number
) {
  const parsed = createGuestReviewSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid review payload.'
    );
  }

  const [created] = await db
    .insert(guestReviews)
    .values(parsed.data)
    .returning();

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'CREATE_GUEST_REVIEW',
    entityType: 'guest_review',
    entityId: String(created.id),
    metadata: { guestName: created.guestName, source: created.source },
  });

  return created;
}

export async function updateGuestReview(
  id: number,
  rawInput: unknown,
  actorUserId: number
) {
  const parsed = updateGuestReviewSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? 'Invalid review update payload.'
    );
  }

  const [updated] = await db
    .update(guestReviews)
    .set(parsed.data)
    .where(eq(guestReviews.id, id))
    .returning();

  if (!updated) {
    throw new NotFoundError('Guest review not found.');
  }

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'UPDATE_GUEST_REVIEW',
    entityType: 'guest_review',
    entityId: String(updated.id),
    metadata: { isFeatured: updated.isFeatured },
  });

  return updated;
}

export async function deleteGuestReview(id: number, actorUserId: number) {
  const [deleted] = await db
    .delete(guestReviews)
    .where(eq(guestReviews.id, id))
    .returning({ id: guestReviews.id });

  if (!deleted) {
    throw new NotFoundError('Guest review not found.');
  }

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'DELETE_GUEST_REVIEW',
    entityType: 'guest_review',
    entityId: String(id),
    metadata: {},
  });

  return deleted;
}
