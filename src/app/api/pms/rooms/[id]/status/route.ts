import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { updateRoomStatus } from '@/services/pms';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(
      ['ADMIN', 'FRONT_DESK', 'HOUSEKEEPING'],
      request
    );
    const { id } = await context.params;
    const roomId = Number(id);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      throw new ValidationError('Invalid room id.');
    }

    const body = await request.json();
    const updated = await updateRoomStatus({
      roomId,
      status: body?.status,
      actorUserId: session.userId,
    });
    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/rooms');
    revalidatePath('/booking');
    revalidatePath('/pms');
    revalidatePath('/pms/front-desk');
    revalidatePath('/pms/rooms');
    revalidatePath('/pms/room-board');
    revalidatePath('/pms/board');
    return NextResponse.json({ room: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
