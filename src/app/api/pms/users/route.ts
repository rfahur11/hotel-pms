import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { createStaffUser, listStaffUsers } from '@/services/users';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN'], request);
    const staff = await listStaffUsers();
    return NextResponse.json({ users: staff });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireStaffRole(['ADMIN'], request);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }
    const created = await createStaffUser(body, session.userId);
    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
