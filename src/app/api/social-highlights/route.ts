import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/http';
import { listSocialHighlights } from '@/services/social';

export async function GET() {
  try {
    const highlights = await listSocialHighlights();
    return NextResponse.json({ highlights });
  } catch (err) {
    return handleApiError(err);
  }
}
