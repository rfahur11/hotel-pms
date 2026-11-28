import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/http';
import { getHotelSettings } from '@/services/settings';

export async function GET() {
  try {
    const settings = await getHotelSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}
