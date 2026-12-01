import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { handleApiError } from '@/lib/http';
import { handleImageUpload } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const result = await handleImageUpload(request, 'social');
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
