import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/http';
import { getPublicReviewsSummary } from '@/services/reviews';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const summary = await getPublicReviewsSummary();
    return NextResponse.json(summary);
  } catch (err) {
    return handleApiError(err);
  }
}
