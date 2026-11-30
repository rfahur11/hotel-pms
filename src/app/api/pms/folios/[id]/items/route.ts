import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { addFolioItem } from '@/services/folio';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const folioId = Number(id);
    if (!Number.isInteger(folioId) || folioId <= 0) {
      throw new ValidationError('Invalid folio id.');
    }

    const body = await request.json();
    const result = await addFolioItem({
      folioId,
      description: body?.description,
      amountCents: Number(body?.amountCents),
      actorUserId: session.userId,
    });
    revalidatePath('/pms');
    revalidatePath('/pms/folios/[bookingId]', 'page');
    revalidatePath('/booking/[code]', 'page');
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
