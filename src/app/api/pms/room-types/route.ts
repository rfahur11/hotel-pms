import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { revalidatePublicHotelData } from '@/lib/cache';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { createRoomType, listAllRoomTypes } from '@/services/room-types';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const roomTypes = await listAllRoomTypes();
    return NextResponse.json({ roomTypes });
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
    const created = await createRoomType(body, session.userId);
    revalidatePublicHotelData();
    revalidatePath('/pms/rooms');
    return NextResponse.json({ roomType: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
