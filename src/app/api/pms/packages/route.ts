import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import {
  createFeaturedPackage,
  listAllFeaturedPackages,
} from '@/services/packages';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const packages = await listAllFeaturedPackages();
    return NextResponse.json({ packages });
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
    const created = await createFeaturedPackage(body, session.userId);
    revalidatePath('/', 'layout');
    revalidatePath('/');
    return NextResponse.json({ package: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
