import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { deletePhysicalRoom, updatePhysicalRoom } from '@/services/pms';

function revalidateRoomPaths() {
  revalidatePath('/');
  revalidatePath('/rooms');
  revalidatePath('/booking');
  revalidatePath('/checkout');
  revalidatePath('/pms');
  revalidatePath('/pms/rooms');
  revalidatePath('/pms/room-board');
  revalidatePath('/pms/board');
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const roomId = Number(id);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      throw new ValidationError('Invalid room id.');
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }

    const room = await updatePhysicalRoom(roomId, body, session.userId);
    revalidateRoomPaths();
    return NextResponse.json({ room });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const roomId = Number(id);
    if (!Number.isInteger(roomId) || roomId <= 0) {
      throw new ValidationError('Invalid room id.');
    }

    const deleted = await deletePhysicalRoom(roomId, session.userId);
    revalidateRoomPaths();
    return NextResponse.json({ deleted });
  } catch (err) {
    return handleApiError(err);
  }
}
