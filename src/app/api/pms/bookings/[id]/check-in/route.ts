import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { checkInBooking } from '@/services/pms';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const bookingId = Number(id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw new ValidationError('Invalid booking id.');
    }

    const body = await request.json();
    const roomId = Number(body?.roomId);
    const updated = await checkInBooking({
      bookingId,
      roomId,
      actorUserId: session.userId,
    });
    revalidatePath('/pms');
    revalidatePath('/pms/front-desk');
    revalidatePath('/pms/room-board');
    return NextResponse.json({ booking: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
