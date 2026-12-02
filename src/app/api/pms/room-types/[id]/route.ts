import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { revalidatePublicHotelData } from '@/lib/cache';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { updateRoomType } from '@/services/room-types';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const roomTypeId = Number(id);
    if (!Number.isInteger(roomTypeId) || roomTypeId <= 0) {
      throw new ValidationError('Invalid room type id.');
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }

    const updated = await updateRoomType(roomTypeId, body, session.userId);
    revalidatePublicHotelData();
    revalidatePath(`/rooms/${updated.slug}`);
    revalidatePath('/pms/rooms');
    return NextResponse.json({ roomType: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
