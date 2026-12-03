import { NextResponse, type NextRequest } from 'next/server';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import {
  getPublicReviewsSummary,
  submitVerifiedStayReview,
} from '@/services/reviews';

export async function GET() {
  try {
    const summary = await getPublicReviewsSummary();
    return NextResponse.json(summary);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }
    const review = await submitVerifiedStayReview(body);
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
