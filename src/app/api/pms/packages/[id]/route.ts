import { NextResponse, type NextRequest } from 'next/server';
import { requireStaffRole } from '@/lib/auth';
import { revalidatePublicHotelData } from '@/lib/cache';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import {
  deleteFeaturedPackage,
  updateFeaturedPackage,
} from '@/services/packages';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const pkgId = Number(id);
    if (!Number.isInteger(pkgId) || pkgId <= 0) {
      throw new ValidationError('Invalid package id.');
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }
    const updated = await updateFeaturedPackage(pkgId, body, session.userId);
    revalidatePublicHotelData();
    return NextResponse.json({ package: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const pkgId = Number(id);
    if (!Number.isInteger(pkgId) || pkgId <= 0) {
      throw new ValidationError('Invalid package id.');
    }
    const deleted = await deleteFeaturedPackage(pkgId, session.userId);
    revalidatePublicHotelData();
    return NextResponse.json({ deleted });
  } catch (err) {
    return handleApiError(err);
  }
}
