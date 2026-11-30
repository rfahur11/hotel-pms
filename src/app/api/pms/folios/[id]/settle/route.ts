import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { settleFolioPayment } from '@/services/folio';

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
    const result = await settleFolioPayment({
      folioId,
      method: body?.method,
      amountCents: Number(body?.amountCents),
      externalRef: body?.externalRef,
      actorUserId: session.userId,
    });
    revalidatePath('/pms');
    revalidatePath('/pms/folios/[bookingId]', 'page');
    revalidatePath('/booking/[code]', 'page');
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleApiError(err);
  }
}
