import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { deleteSocialHighlight } from '@/services/social';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const highlightId = Number(id);
    if (!Number.isInteger(highlightId) || highlightId <= 0) {
      throw new ValidationError('Invalid highlight id.');
    }
    const deleted = await deleteSocialHighlight(highlightId, session.userId);
    return NextResponse.json({ deleted });
  } catch (err) {
    return handleApiError(err);
  }
}
