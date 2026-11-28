import crypto from 'node:crypto';
import { and, eq, gt, lt, lte, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import {
  auditLogs,
  bookings,
  folios,
  hotelSettings,
  payments,
  rooms,
  roomTypes,
} from '@/db/schema';
import { ConflictError, NotFoundError, ValidationError } from '@/lib/errors';
import { computeMinAvailableRooms, parseDateRange } from './availability';

export const ONLINE_HOLD_TTL_MS = 15 * 60 * 1000;

export const createBookingInputSchema = z.object({
  roomTypeId: z.number().int().positive(),
  checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guestsCount: z.number().int().min(1).max(10),
  guestName: z.string().trim().min(2).max(120),
  guestEmail: z.string().trim().email().max(160),
  guestPhone: z.string().trim().min(6).max(32),
  paymentMethod: z.enum(['ONLINE', 'PAY_AT_HOTEL']),
  idempotencyKey: z.string().trim().min(8).max(128),
});

export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;

export interface CreateBookingResult {
  id: number;
  bookingCode: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmountCents: number;
  nightsCount: number;
  expiresAt: Date | null;
  arrivalCutoffAt: Date | null;
  replayed: boolean;
}

function generateBookingCode(now: Date): string {
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `HTL-${datePart}-${randPart}`;
}

export async function createBooking(
  rawInput: CreateBookingInput,
  now: Date = new Date()
): Promise<CreateBookingResult> {
  const parsed = createBookingInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;
  const { nightsCount } = parseDateRange(input.checkInDate, input.checkOutDate);

  return db.transaction(async (tx) => {
    // B2: Idempotency check
    const [existing] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.idempotencyKey, input.idempotencyKey));

    if (existing) {
      return {
        id: existing.id,
        bookingCode: existing.bookingCode,
        status: existing.status,
        paymentMethod: existing.paymentMethod,
        paymentStatus: existing.paymentStatus,
        totalAmountCents: existing.totalAmountCents,
        nightsCount: existing.nightsCount,
        expiresAt: existing.expiresAt,
        arrivalCutoffAt: existing.arrivalCutoffAt,
        replayed: true,
      };
    }

    // B1: Pessimistic row-level lock on room_types to serialize concurrent bookings
    const lockedRows = await tx.execute(
      sql`SELECT id, base_rate_cents, max_guests FROM ${roomTypes} WHERE id = ${input.roomTypeId} FOR UPDATE`
    );
    const rt = lockedRows.rows[0] as
      | { id: number; base_rate_cents: number; max_guests: number }
      | undefined;

    if (!rt) {
      throw new NotFoundError(`Room type ${input.roomTypeId} not found.`);
    }
    if (input.guestsCount > rt.max_guests) {
      throw new ValidationError(
        `Guest count (${input.guestsCount}) exceeds room capacity (${rt.max_guests}).`
      );
    }

    const roomStats = await tx
      .select({
        total: sql<number>`count(*)::int`,
        maintenance: sql<number>`count(*) filter (where ${rooms.status} = 'MAINTENANCE')::int`,
      })
      .from(rooms)
      .where(eq(rooms.roomTypeId, input.roomTypeId));

    const totalRooms = roomStats[0]?.total ?? 0;
    const maintenanceRooms = roomStats[0]?.maintenance ?? 0;

    const overlapping = await tx
      .select({
        checkInDate: bookings.checkInDate,
        checkOutDate: bookings.checkOutDate,
        status: bookings.status,
        expiresAt: bookings.expiresAt,
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.roomTypeId, input.roomTypeId),
          lt(bookings.checkInDate, input.checkOutDate),
          gt(bookings.checkOutDate, input.checkInDate),
          or(
            eq(bookings.status, 'CONFIRMED'),
            eq(bookings.status, 'CHECKED_IN'),
            and(eq(bookings.status, 'PENDING_PAYMENT'), gt(bookings.expiresAt, now))
          )
        )
      );

    const available = computeMinAvailableRooms(
      totalRooms,
      maintenanceRooms,
      overlapping,
      input.checkInDate,
      input.checkOutDate,
      now
    );

    if (available < 1) {
      throw new ConflictError('No rooms available for the selected dates.');
    }

    const [settingsRow] = await tx
      .select({ arrivalCutoffHour: hotelSettings.arrivalCutoffHour })
      .from(hotelSettings)
      .where(eq(hotelSettings.id, 1));
    const cutoffHour = String(settingsRow?.arrivalCutoffHour ?? 18).padStart(2, '0');

    const totalAmountCents = nightsCount * rt.base_rate_cents;
    const isOnline = input.paymentMethod === 'ONLINE';
    const expiresAt = isOnline ? new Date(now.getTime() + ONLINE_HOLD_TTL_MS) : null;
    const arrivalCutoffAt = isOnline
      ? null
      : new Date(`${input.checkInDate}T${cutoffHour}:00:00+07:00`);
    const initialStatus = isOnline ? 'PENDING_PAYMENT' : 'CONFIRMED';

    const [created] = await tx
      .insert(bookings)
      .values({
        bookingCode: generateBookingCode(now),
        roomTypeId: input.roomTypeId,
        guestName: input.guestName,
        guestEmail: input.guestEmail.toLowerCase(),
        guestPhone: input.guestPhone,
        guestsCount: input.guestsCount,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        nightsCount,
        totalAmountCents,
        paymentMethod: input.paymentMethod,
        paymentStatus: 'UNPAID',
        status: initialStatus,
        idempotencyKey: input.idempotencyKey,
        expiresAt,
        arrivalCutoffAt,
      })
      .returning();

    const [folio] = await tx
      .insert(folios)
      .values({
        bookingId: created.id,
        roomTotalCents: totalAmountCents,
        extrasTotalCents: 0,
        paidTotalCents: 0,
        balanceCents: totalAmountCents,
      })
      .returning();

    if (isOnline) {
      await tx.insert(payments).values({
        bookingId: created.id,
        folioId: folio.id,
        method: 'ONLINE',
        amountCents: totalAmountCents,
        status: 'PENDING',
      });
    }

    await tx.insert(auditLogs).values({
      action: 'BOOKING_CREATED',
      entityType: 'booking',
      entityId: String(created.id),
      metadata: {
        bookingCode: created.bookingCode,
        paymentMethod: input.paymentMethod,
        status: initialStatus,
        totalAmountCents,
      },
    });

    return {
      id: created.id,
      bookingCode: created.bookingCode,
      status: created.status,
      paymentMethod: created.paymentMethod,
      paymentStatus: created.paymentStatus,
      totalAmountCents: created.totalAmountCents,
      nightsCount: created.nightsCount,
      expiresAt: created.expiresAt,
      arrivalCutoffAt: created.arrivalCutoffAt,
      replayed: false,
    };
  });
}

export async function expireStalePendingBookings(now: Date = new Date()): Promise<number> {
  const expired = await db
    .update(bookings)
    .set({ status: 'EXPIRED', updatedAt: now })
    .where(
      and(
        eq(bookings.status, 'PENDING_PAYMENT'),
        lte(bookings.expiresAt, now)
      )
    )
    .returning({ id: bookings.id });

  return expired.length;
}
