import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, bookings, folios, rooms, roomTypes } from '@/db/schema';
import { ConflictError, NotFoundError, ValidationError } from '@/lib/errors';

export const updateRoomStatusSchema = z.object({
  roomId: z.number().int().positive(),
  status: z.enum(['CLEAN', 'DIRTY', 'OCCUPIED', 'MAINTENANCE']),
  actorUserId: z.number().int().positive(),
});

export async function listRooms(statusFilter?: string) {
  const validStatuses = ['CLEAN', 'DIRTY', 'OCCUPIED', 'MAINTENANCE'] as const;
  if (statusFilter && !validStatuses.includes(statusFilter as never)) {
    throw new ValidationError(`Invalid room status filter: ${statusFilter}`);
  }

  const rows = await db
    .select({
      id: rooms.id,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      storedStatus: rooms.status,
      roomTypeId: rooms.roomTypeId,
      roomTypeName: roomTypes.name,
      baseRateCents: roomTypes.baseRateCents,
      currentBookingId: bookings.id,
      currentBookingCode: bookings.bookingCode,
      currentGuestName: bookings.guestName,
      currentCheckOutDate: bookings.checkOutDate,
      updatedAt: rooms.updatedAt,
    })
    .from(rooms)
    .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
    .leftJoin(
      bookings,
      and(eq(bookings.assignedRoomId, rooms.id), eq(bookings.status, 'CHECKED_IN')),
    )
    .orderBy(asc(rooms.roomNumber));

  const mapped = rows.map((r) => {
    const isOccupied = r.currentBookingId !== null;
    const effectiveStatus: (typeof validStatuses)[number] = isOccupied
      ? 'OCCUPIED'
      : r.storedStatus;
    return {
      id: r.id,
      roomNumber: r.roomNumber,
      floor: r.floor,
      status: effectiveStatus,
      housekeepingStatus: r.storedStatus,
      roomTypeId: r.roomTypeId,
      roomTypeName: r.roomTypeName,
      baseRateCents: r.baseRateCents,
      currentBookingId: r.currentBookingId,
      currentBookingCode: r.currentBookingCode,
      currentGuestName: r.currentGuestName,
      currentCheckOutDate: r.currentCheckOutDate,
      updatedAt: r.updatedAt,
    };
  });

  if (statusFilter) {
    return mapped.filter((r) => r.status === statusFilter);
  }
  return mapped;
}

export async function listUnassignedConfirmedBookings() {
  return db
    .select({
      id: bookings.id,
      bookingCode: bookings.bookingCode,
      guestName: bookings.guestName,
      checkInDate: bookings.checkInDate,
      checkOutDate: bookings.checkOutDate,
      roomTypeId: bookings.roomTypeId,
      roomTypeName: roomTypes.name,
    })
    .from(bookings)
    .innerJoin(roomTypes, eq(bookings.roomTypeId, roomTypes.id))
    .where(and(eq(bookings.status, 'CONFIRMED'), isNull(bookings.assignedRoomId)))
    .orderBy(asc(bookings.checkInDate), asc(bookings.id));
}

export async function updateRoomStatus(
  rawInput: z.infer<typeof updateRoomStatusSchema>
) {
  const parsed = updateRoomStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(rooms)
      .where(eq(rooms.id, input.roomId));

    if (!existing) {
      throw new NotFoundError(`Room ${input.roomId} not found.`);
    }

    const [updated] = await tx
      .update(rooms)
      .set({ status: input.status, updatedAt: new Date() })
      .where(eq(rooms.id, input.roomId))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId: input.actorUserId,
      action: 'ROOM_STATUS_UPDATED',
      entityType: 'room',
      entityId: String(updated.id),
      metadata: {
        roomNumber: updated.roomNumber,
        from: existing.status,
        to: input.status,
      },
    });

    return updated;
  });
}

export async function checkInBooking(params: {
  bookingId: number;
  roomId: number;
  actorUserId: number;
}) {
  if (!Number.isInteger(params.bookingId) || !Number.isInteger(params.roomId)) {
    throw new ValidationError('Valid bookingId and roomId are required.');
  }

  return db.transaction(async (tx) => {
    const lockedBooking = await tx.execute(
      sql`SELECT id, booking_code, room_type_id, status FROM ${bookings} WHERE id = ${params.bookingId} FOR UPDATE`
    );
    const booking = lockedBooking.rows[0] as
      | { id: number; booking_code: string; room_type_id: number; status: string }
      | undefined;

    if (!booking) {
      throw new NotFoundError(`Booking ${params.bookingId} not found.`);
    }
    if (booking.status !== 'CONFIRMED') {
      throw new ConflictError(
        `Cannot check in booking in status ${booking.status}. Must be CONFIRMED.`
      );
    }

    const lockedRoom = await tx.execute(
      sql`SELECT id, room_number, room_type_id, status FROM ${rooms} WHERE id = ${params.roomId} FOR UPDATE`
    );
    const room = lockedRoom.rows[0] as
      | { id: number; room_number: string; room_type_id: number; status: string }
      | undefined;

    if (!room) {
      throw new NotFoundError(`Room ${params.roomId} not found.`);
    }
    if (room.room_type_id !== booking.room_type_id) {
      throw new ValidationError(
        `Room ${room.room_number} does not match the booked room type.`
      );
    }
    if (room.status !== 'CLEAN') {
      throw new ConflictError(
        `Room ${room.room_number} is currently ${room.status}; only CLEAN rooms can be assigned.`
      );
    }

    await tx
      .update(rooms)
      .set({ status: 'OCCUPIED', updatedAt: new Date() })
      .where(eq(rooms.id, room.id));

    const [updatedBooking] = await tx
      .update(bookings)
      .set({
        status: 'CHECKED_IN',
        assignedRoomId: room.id,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId: params.actorUserId,
      action: 'BOOKING_CHECKED_IN',
      entityType: 'booking',
      entityId: String(booking.id),
      metadata: {
        bookingCode: booking.booking_code,
        roomId: room.id,
        roomNumber: room.room_number,
      },
    });

    return updatedBooking;
  });
}

export async function checkOutBooking(params: {
  bookingId: number;
  actorUserId: number;
}) {
  if (!Number.isInteger(params.bookingId)) {
    throw new ValidationError('Valid bookingId is required.');
  }

  return db.transaction(async (tx) => {
    const lockedBooking = await tx.execute(
      sql`SELECT id, booking_code, assigned_room_id, status FROM ${bookings} WHERE id = ${params.bookingId} FOR UPDATE`
    );
    const booking = lockedBooking.rows[0] as
      | {
          id: number;
          booking_code: string;
          assigned_room_id: number | null;
          status: string;
        }
      | undefined;

    if (!booking) {
      throw new NotFoundError(`Booking ${params.bookingId} not found.`);
    }
    if (booking.status !== 'CHECKED_IN') {
      throw new ConflictError(
        `Cannot check out booking in status ${booking.status}. Must be CHECKED_IN.`
      );
    }

    const [folio] = await tx
      .select()
      .from(folios)
      .where(eq(folios.bookingId, booking.id));

    if (folio && folio.balanceCents > 0) {
      throw new ConflictError(
        `Folio has unpaid balance (${folio.balanceCents}). Settle payment before check-out.`
      );
    }

    const [updatedBooking] = await tx
      .update(bookings)
      .set({ status: 'CHECKED_OUT', updatedAt: new Date() })
      .where(eq(bookings.id, booking.id))
      .returning();

    if (booking.assigned_room_id) {
      await tx
        .update(rooms)
        .set({ status: 'DIRTY', updatedAt: new Date() })
        .where(eq(rooms.id, booking.assigned_room_id));
    }

    await tx.insert(auditLogs).values({
      actorUserId: params.actorUserId,
      action: 'BOOKING_CHECKED_OUT',
      entityType: 'booking',
      entityId: String(booking.id),
      metadata: {
        bookingCode: booking.booking_code,
        assignedRoomId: booking.assigned_room_id,
      },
    });

    return updatedBooking;
  });
}
