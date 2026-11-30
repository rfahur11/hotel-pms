import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { createBooking } from '@/services/booking';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }

    const result = await createBooking(body as never);
    revalidatePath('/', 'layout');
    revalidatePath('/pms');
    revalidatePath('/pms/front-desk');
    revalidatePath('/pms/room-board');
    return NextResponse.json(result, { status: result.replayed ? 200 : 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
