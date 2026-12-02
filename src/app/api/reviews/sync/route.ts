import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { revalidatePublicHotelData } from '@/lib/cache';
import { handleApiError } from '@/lib/http';
import { syncGoogleReviews } from '@/services/reviews';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    let force = true;
    try {
      const body = (await request.json()) as { force?: boolean };
      if (typeof body?.force === 'boolean') force = body.force;
    } catch {
      // Empty body defaults to force: true for manual Sync Now button
    }

    const result = await syncGoogleReviews({
      force,
      actorUserId: session.userId,
    });
    revalidatePublicHotelData();
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
