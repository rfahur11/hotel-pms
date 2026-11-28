import { desc, eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/db';
import { bookings, folios, rooms, roomTypes } from '@/db/schema';
import { requireStaffRole } from '@/lib/auth';
import { handleApiError } from '@/lib/http';

export async function GET(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);

    const rows = await db
      .select({
        id: bookings.id,
        bookingCode: bookings.bookingCode,
        guestName: bookings.guestName,
        guestEmail: bookings.guestEmail,
        guestPhone: bookings.guestPhone,
        checkInDate: bookings.checkInDate,
        checkOutDate: bookings.checkOutDate,
        nightsCount: bookings.nightsCount,
        status: bookings.status,
        paymentMethod: bookings.paymentMethod,
        paymentStatus: bookings.paymentStatus,
        totalAmountCents: bookings.totalAmountCents,
        roomTypeId: bookings.roomTypeId,
        roomTypeName: roomTypes.name,
        assignedRoomNumber: rooms.roomNumber,
        folioId: folios.id,
        balanceCents: folios.balanceCents,
      })
      .from(bookings)
      .innerJoin(roomTypes, eq(bookings.roomTypeId, roomTypes.id))
      .leftJoin(rooms, eq(bookings.assignedRoomId, rooms.id))
      .leftJoin(folios, eq(folios.bookingId, bookings.id))
      .orderBy(desc(bookings.createdAt))
      .limit(100);

    return NextResponse.json({ bookings: rows });
  } catch (err) {
    return handleApiError(err);
  }
}
