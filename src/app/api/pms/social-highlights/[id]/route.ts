import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { revalidatePublicHotelData } from '@/lib/cache';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { deleteSocialHighlight, updateSocialHighlight } from '@/services/social';

export async function PATCH(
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
    const body = await request.json();
    const updated = await updateSocialHighlight(highlightId, body, session.userId);
    revalidatePublicHotelData();
    return NextResponse.json({ highlight: updated });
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
    const highlightId = Number(id);
    if (!Number.isInteger(highlightId) || highlightId <= 0) {
      throw new ValidationError('Invalid highlight id.');
    }
    const deleted = await deleteSocialHighlight(highlightId, session.userId);
    revalidatePublicHotelData();
    return NextResponse.json({ deleted });
  } catch (err) {
    return handleApiError(err);
  }
}
