import { and, asc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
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

export const createPhysicalRoomSchema = z.object({
  roomNumber: z
    .string()
    .trim()
    .min(1, 'Room number is required.')
    .max(20, 'Room number must be 20 characters or fewer.'),
  floor: z.coerce
    .number()
    .int()
    .min(1, 'Floor must be at least 1.')
    .max(99, 'Floor must be 99 or less.'),
  roomTypeId: z.coerce.number().int().positive('Valid roomTypeId is required.'),
  status: z.enum(['CLEAN', 'DIRTY', 'MAINTENANCE']).default('CLEAN'),
});

export const updatePhysicalRoomSchema = z.object({
  roomNumber: z
    .string()
    .trim()
    .min(1, 'Room number is required.')
    .max(20, 'Room number must be 20 characters or fewer.')
    .optional(),
  floor: z.coerce
    .number()
    .int()
    .min(1, 'Floor must be at least 1.')
    .max(99, 'Floor must be 99 or less.')
    .optional(),
  roomTypeId: z.coerce.number().int().positive('Valid roomTypeId is required.').optional(),
  status: z.enum(['CLEAN', 'DIRTY', 'MAINTENANCE']).optional(),
});

export async function createPhysicalRoom(rawInput: unknown, actorUserId: number) {
  const parsed = createPhysicalRoomSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  return db.transaction(async (tx) => {
    const [rt] = await tx
      .select({ id: roomTypes.id, name: roomTypes.name })
      .from(roomTypes)
      .where(eq(roomTypes.id, input.roomTypeId));
    if (!rt) {
      throw new NotFoundError(`Room type ${input.roomTypeId} not found.`);
    }

    const [dup] = await tx
      .select({ id: rooms.id })
      .from(rooms)
      .where(eq(rooms.roomNumber, input.roomNumber));
    if (dup) {
      throw new ConflictError(`Room number "${input.roomNumber}" already exists.`);
    }

    const [created] = await tx
      .insert(rooms)
      .values({
        roomNumber: input.roomNumber,
        floor: input.floor,
        roomTypeId: input.roomTypeId,
        status: input.status,
      })
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'ROOM_CREATED',
      entityType: 'room',
      entityId: String(created.id),
      metadata: {
        roomNumber: created.roomNumber,
        floor: created.floor,
        roomTypeId: created.roomTypeId,
        status: created.status,
      },
    });

    return created;
  });
}

export async function updatePhysicalRoom(
  roomId: number,
  rawInput: unknown,
  actorUserId: number
) {
  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new ValidationError('Invalid room id.');
  }
  const parsed = updatePhysicalRoomSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(rooms)
      .where(eq(rooms.id, roomId));
    if (!existing) {
      throw new NotFoundError(`Room ${roomId} not found.`);
    }

    if (input.roomNumber !== undefined && input.roomNumber !== existing.roomNumber) {
      const [dup] = await tx
        .select({ id: rooms.id })
        .from(rooms)
        .where(and(eq(rooms.roomNumber, input.roomNumber), ne(rooms.id, roomId)));
      if (dup) {
        throw new ConflictError(`Room number "${input.roomNumber}" already exists.`);
      }
    }

    if (input.roomTypeId !== undefined && input.roomTypeId !== existing.roomTypeId) {
      const [rt] = await tx
        .select({ id: roomTypes.id })
        .from(roomTypes)
        .where(eq(roomTypes.id, input.roomTypeId));
      if (!rt) {
        throw new NotFoundError(`Room type ${input.roomTypeId} not found.`);
      }

      const [activeAssigned] = await tx
        .select({ id: bookings.id, bookingCode: bookings.bookingCode })
        .from(bookings)
        .where(
          and(
            eq(bookings.assignedRoomId, roomId),
            inArray(bookings.status, ['CONFIRMED', 'CHECKED_IN'])
          )
        );
      if (activeAssigned) {
        throw new ConflictError(
          `Cannot reassign room type while booking ${activeAssigned.bookingCode} is assigned to this room.`
        );
      }
    }

    if (input.status !== undefined) {
      const [checkedIn] = await tx
        .select({ id: bookings.id, bookingCode: bookings.bookingCode })
        .from(bookings)
        .where(
          and(
            eq(bookings.assignedRoomId, roomId),
            eq(bookings.status, 'CHECKED_IN')
          )
        );
      if (checkedIn) {
        throw new ConflictError(
          `Cannot change status while guest (${checkedIn.bookingCode}) is checked in.`
        );
      }
    }

    const [updated] = await tx
      .update(rooms)
      .set({
        ...(input.roomNumber !== undefined ? { roomNumber: input.roomNumber } : {}),
        ...(input.floor !== undefined ? { floor: input.floor } : {}),
        ...(input.roomTypeId !== undefined ? { roomTypeId: input.roomTypeId } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        updatedAt: new Date(),
      })
      .where(eq(rooms.id, roomId))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'ROOM_UPDATED',
      entityType: 'room',
      entityId: String(updated.id),
      metadata: {
        from: {
          roomNumber: existing.roomNumber,
          floor: existing.floor,
          roomTypeId: existing.roomTypeId,
          status: existing.status,
        },
        to: {
          roomNumber: updated.roomNumber,
          floor: updated.floor,
          roomTypeId: updated.roomTypeId,
          status: updated.status,
        },
      },
    });

    return updated;
  });
}

export async function deletePhysicalRoom(roomId: number, actorUserId: number) {
  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new ValidationError('Invalid room id.');
  }

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(rooms)
      .where(eq(rooms.id, roomId));
    if (!existing) {
      throw new NotFoundError(`Room ${roomId} not found.`);
    }

    const activeBookings = await tx
      .select({
        id: bookings.id,
        bookingCode: bookings.bookingCode,
        status: bookings.status,
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.assignedRoomId, roomId),
          inArray(bookings.status, ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'])
        )
      );

    if (activeBookings.length > 0) {
      const codes = activeBookings.map((b) => b.bookingCode).join(', ');
      throw new ConflictError(
        `Cannot delete room ${existing.roomNumber} because it is assigned to active/upcoming reservation(s): ${codes}.`
      );
    }

    const [deleted] = await tx
      .delete(rooms)
      .where(eq(rooms.id, roomId))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'ROOM_DELETED',
      entityType: 'room',
      entityId: String(deleted.id),
      metadata: {
        roomNumber: deleted.roomNumber,
        floor: deleted.floor,
        roomTypeId: deleted.roomTypeId,
      },
    });

    return deleted;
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
