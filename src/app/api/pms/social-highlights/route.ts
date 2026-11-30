import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { createSocialHighlight, listSocialHighlights } from '@/services/social';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const highlights = await listSocialHighlights();
    return NextResponse.json({ highlights });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }
    const created = await createSocialHighlight(body, session.userId);
    revalidatePath('/', 'layout');
    revalidatePath('/');
    return NextResponse.json({ highlight: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
