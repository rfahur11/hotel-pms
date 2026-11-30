import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { updateBallroomInquiryStatus } from '@/services/ballroom';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const inquiryId = Number(id);
    if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
      throw new ValidationError('Invalid inquiry id.');
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }

    const inquiry = await updateBallroomInquiryStatus(inquiryId, body, session.userId);
    revalidatePath('/pms/rooms');
    return NextResponse.json({ inquiry });
  } catch (err) {
    return handleApiError(err);
  }
}
