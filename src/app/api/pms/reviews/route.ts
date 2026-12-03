import { asc } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/db';
import { roomTypes } from '@/db/schema';
import { requireStaffRole } from '@/lib/auth';
import { revalidatePublicHotelData } from '@/lib/cache';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import {
  createGuestReview,
  getPublicReviewsSummary,
  listGuestReviews,
} from '@/services/reviews';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const [summary, reviews, rooms] = await Promise.all([
      getPublicReviewsSummary(),
      listGuestReviews(),
      db
        .select({ id: roomTypes.id, name: roomTypes.name })
        .from(roomTypes)
        .orderBy(asc(roomTypes.baseRateCents)),
    ]);
    return NextResponse.json({ summary, reviews, roomTypes: rooms });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }
    const review = await createGuestReview(body, session.userId);
    revalidatePublicHotelData();
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
