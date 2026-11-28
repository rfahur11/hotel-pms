import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { handleApiError } from '@/lib/http';
import { listRooms } from '@/services/pms';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK', 'HOUSEKEEPING'], request);
    const statusFilter = request.nextUrl.searchParams.get('status') ?? undefined;
    const rooms = await listRooms(statusFilter);
    return NextResponse.json({ rooms });
  } catch (err) {
    return handleApiError(err);
  }
}
