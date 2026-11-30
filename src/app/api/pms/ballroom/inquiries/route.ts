import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { handleApiError } from '@/lib/http';
import { listBallroomInquiries } from '@/services/ballroom';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const inquiries = await listBallroomInquiries();
    return NextResponse.json({ inquiries });
  } catch (err) {
    return handleApiError(err);
  }
}
