import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/http';
import { getSyncPulse } from '@/services/sync';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const pulse = await getSyncPulse();
    return NextResponse.json(pulse, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'CDN-Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
