import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { handleApiError } from '@/lib/http';
import { listRooms, listUnassignedConfirmedBookings } from '@/services/pms';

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
