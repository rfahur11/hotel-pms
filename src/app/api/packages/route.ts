import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/http';
import { listActiveFeaturedPackages } from '@/services/packages';

export async function GET() {
  try {
    const packages = await listActiveFeaturedPackages();
    return NextResponse.json({ packages });
  } catch (err) {
    return handleApiError(err);
  }
}
