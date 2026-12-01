import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { updateStaffUser } from '@/services/users';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(['ADMIN'], request);
    const { id } = await context.params;
    const targetUserId = Number(id);
    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      throw new ValidationError('Invalid staff user id.');
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }

    const updated = await updateStaffUser(targetUserId, body, session.userId);
    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
