import { NextResponse, type NextRequest } from 'next/server';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import { getAvailableRoomTypes } from '@/services/availability';

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const checkInDate = sp.get('checkIn') ?? '';
    const checkOutDate = sp.get('checkOut') ?? '';
    const guestsRaw = sp.get('guests') ?? '1';
    const guests = Number(guestsRaw);

    if (!checkInDate || !checkOutDate) {
      throw new ValidationError('Query params checkIn and checkOut are required.');
    }

    const roomTypes = await getAvailableRoomTypes({
      checkInDate,
      checkOutDate,
      guests,
    });

    return NextResponse.json({
      checkInDate,
      checkOutDate,
      guests,
      roomTypes,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
