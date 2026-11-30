import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { createBallroomInquiry } from '@/services/ballroom';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }

    const inquiry = await createBallroomInquiry(body);
    revalidatePath('/', 'layout');
    revalidatePath('/pms/rooms');
    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
