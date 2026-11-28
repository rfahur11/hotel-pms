import { and, asc, eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/db';
import {
  bookings,
  folioItems,
  folios,
  payments,
  rooms,
  roomTypes,
} from '@/db/schema';
import { requireStaffRole } from '@/lib/auth';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);
    const { id } = await context.params;
    const bookingId = Number(id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw new ValidationError('Invalid booking id.');
    }

    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId));

    if (!booking) {
      throw new NotFoundError(`Booking ${bookingId} not found.`);
    }

    const [roomType] = await db
      .select()
      .from(roomTypes)
      .where(eq(roomTypes.id, booking.roomTypeId));

    const assignedRoom = booking.assignedRoomId
      ? (
          await db
            .select()
            .from(rooms)
            .where(eq(rooms.id, booking.assignedRoomId))
        )[0] ?? null
      : null;

    const eligibleCleanRooms = await db
      .select({ id: rooms.id, roomNumber: rooms.roomNumber, floor: rooms.floor })
      .from(rooms)
      .where(
        and(eq(rooms.roomTypeId, booking.roomTypeId), eq(rooms.status, 'CLEAN'))
      )
      .orderBy(asc(rooms.roomNumber));

    const [folio] = await db
      .select()
      .from(folios)
      .where(eq(folios.bookingId, booking.id));

    const items = folio
      ? await db
          .select()
          .from(folioItems)
          .where(eq(folioItems.folioId, folio.id))
      : [];

    const txPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.bookingId, booking.id));

    return NextResponse.json({
      booking,
      roomType: roomType ?? null,
      assignedRoom,
      eligibleCleanRooms,
      folio: folio ? { ...folio, items } : null,
      payments: txPayments,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
