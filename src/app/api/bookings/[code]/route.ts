import { eq } from 'drizzle-orm';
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
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@/lib/errors';
import { handleApiError } from '@/lib/http';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const contact = request.nextUrl.searchParams.get('contact')?.trim() ?? '';
    if (!contact) {
      throw new ValidationError('Query param contact (email or phone) is required.');
    }

    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.bookingCode, code));

    if (!booking) {
      throw new NotFoundError(`Booking ${code} not found.`);
    }

    // Anti-BOLA/IDOR check: guest must prove matching email or phone
    const emailMatches = booking.guestEmail.toLowerCase() === contact.toLowerCase();
    const phoneMatches = booking.guestPhone === contact;
    if (!emailMatches && !phoneMatches) {
      throw new ForbiddenError('Contact does not match booking record.');
    }

    const [roomType] = await db
      .select({ id: roomTypes.id, name: roomTypes.name, slug: roomTypes.slug })
      .from(roomTypes)
      .where(eq(roomTypes.id, booking.roomTypeId));

    const assignedRoom = booking.assignedRoomId
      ? (
          await db
            .select({ id: rooms.id, roomNumber: rooms.roomNumber, floor: rooms.floor })
            .from(rooms)
            .where(eq(rooms.id, booking.assignedRoomId))
        )[0] ?? null
      : null;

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
      booking: {
        id: booking.id,
        bookingCode: booking.bookingCode,
        status: booking.status,
        paymentMethod: booking.paymentMethod,
        paymentStatus: booking.paymentStatus,
        checkInDate: booking.checkInDate,
        checkOutDate: booking.checkOutDate,
        nightsCount: booking.nightsCount,
        guestsCount: booking.guestsCount,
        totalAmountCents: booking.totalAmountCents,
        guestName: booking.guestName,
        expiresAt: booking.expiresAt,
        arrivalCutoffAt: booking.arrivalCutoffAt,
        roomType: roomType ?? null,
        assignedRoom,
      },
      folio: folio ? { ...folio, items } : null,
      payments: txPayments,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
