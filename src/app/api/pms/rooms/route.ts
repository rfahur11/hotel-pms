import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import {
  createPhysicalRoom,
  listRooms,
  listUnassignedConfirmedBookings,
} from '@/services/pms';

export const dynamic = 'force-dynamic';

function revalidateRoomPaths() {
  revalidatePath('/', 'layout');
  revalidatePath('/');
  revalidatePath('/rooms');
  revalidatePath('/booking');
  revalidatePath('/checkout');
  revalidatePath('/pms');
  revalidatePath('/pms/rooms');
  revalidatePath('/pms/room-board');
  revalidatePath('/pms/board');
}

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK', 'HOUSEKEEPING'], request);
    const statusFilter = request.nextUrl.searchParams.get('status') ?? undefined;
    const [rooms, unassignedConfirmed] = await Promise.all([
      listRooms(statusFilter),
      listUnassignedConfirmedBookings(),
    ]);
    return NextResponse.json({ rooms, unassignedConfirmed });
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

    const room = await createPhysicalRoom(body, session.userId);
    revalidateRoomPaths();
    return NextResponse.json({ room }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
