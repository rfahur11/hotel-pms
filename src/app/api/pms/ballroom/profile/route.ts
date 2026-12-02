import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { revalidatePublicHotelData } from '@/lib/cache';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { getBallroomProfile, updateBallroomProfile } from '@/services/ballroom';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const profile = await getBallroomProfile();
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }

    const profile = await updateBallroomProfile(body, session.userId);
    revalidatePublicHotelData();
    revalidatePath('/pms/rooms');
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}
