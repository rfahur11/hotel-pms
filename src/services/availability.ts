import { and, eq, gte, gt, lt, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, rooms, roomTypes } from '@/db/schema';
import { ValidationError } from '@/lib/errors';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_STAY_NIGHTS = 90;

export interface ParsedDateRange {
  checkInDate: string;
  checkOutDate: string;
  nightsCount: number;
}

export function parseDateRange(checkInDate: string, checkOutDate: string): ParsedDateRange {
  if (!DATE_RE.test(checkInDate) || !DATE_RE.test(checkOutDate)) {
    throw new ValidationError('Dates must be in YYYY-MM-DD format.');
  }
  const start = new Date(`${checkInDate}T00:00:00Z`);
  const end = new Date(`${checkOutDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ValidationError('Invalid calendar date.');
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  if (diffDays <= 0) {
    throw new ValidationError('checkOutDate must be after checkInDate.');
  }
  if (diffDays > MAX_STAY_NIGHTS) {
    throw new ValidationError(`Stay cannot exceed ${MAX_STAY_NIGHTS} nights.`);
  }
  return { checkInDate, checkOutDate, nightsCount: diffDays };
}

export interface BlockingBookingSlice {
  checkInDate: string;
  checkOutDate: string;
  status: 'PENDING_PAYMENT' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'EXPIRED';
  expiresAt: Date | null;
}

/**
 * Computes minimum available rooms across every night in [checkInDate, checkOutDate).
 * Complexity: O(N * B) where N <= 90 nights and B is overlapping bookings.
 */
export function computeMinAvailableRooms(
  totalPhysicalRooms: number,
  maintenanceRooms: number,
  overlappingBookings: BlockingBookingSlice[],
  checkInDate: string,
  checkOutDate: string,
  now: Date = new Date()
): number {
  const sellableCapacity = Math.max(0, totalPhysicalRooms - maintenanceRooms);
  if (sellableCapacity === 0) return 0;

  const activeBookings = overlappingBookings.filter((b) => {
    if (b.status === 'CONFIRMED' || b.status === 'CHECKED_IN') return true;
    if (b.status === 'PENDING_PAYMENT') {
      return b.expiresAt !== null && b.expiresAt.getTime() > now.getTime();
    }
    return false;
  });

  const startMs = new Date(`${checkInDate}T00:00:00Z`).getTime();
  const endMs = new Date(`${checkOutDate}T00:00:00Z`).getTime();
  let minAvailable = sellableCapacity;

  for (let dayMs = startMs; dayMs < endMs; dayMs += 86_400_000) {
    const nightIso = new Date(dayMs).toISOString().slice(0, 10);
    let occupiedCount = 0;
    for (const b of activeBookings) {
      if (b.checkInDate <= nightIso && nightIso < b.checkOutDate) {
        occupiedCount += 1;
      }
    }
    const availableTonight = Math.max(0, sellableCapacity - occupiedCount);
    if (availableTonight < minAvailable) {
      minAvailable = availableTonight;
    }
    if (minAvailable === 0) break;
  }

  return minAvailable;
}

export interface AvailableRoomTypeResult {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  baseRateCents: number;
  sizeSqm: number;
  bedType: string;
  maxGuests: number;
  amenities: string[];
  images: string[];
  availableRooms: number;
  nightsCount: number;
  totalAmountCents: number;
}

export async function getAvailableRoomTypes(params: {
  checkInDate: string;
  checkOutDate: string;
  guests: number;
}): Promise<AvailableRoomTypeResult[]> {
  const { checkInDate, checkOutDate, nightsCount } = parseDateRange(
    params.checkInDate,
    params.checkOutDate
  );
  const { guests } = params;
  if (!Number.isInteger(guests) || guests < 1 || guests > 10) {
    throw new ValidationError('guests must be an integer between 1 and 10.');
  }

  const now = new Date();
  const [types, roomCounts, overlapping] = await Promise.all([
    db
      .select({
        id: roomTypes.id,
        slug: roomTypes.slug,
        name: roomTypes.name,
        category: roomTypes.category,
        description: roomTypes.description,
        baseRateCents: roomTypes.baseRateCents,
        sizeSqm: roomTypes.sizeSqm,
        bedType: roomTypes.bedType,
        maxGuests: roomTypes.maxGuests,
        amenities: roomTypes.amenities,
        images: roomTypes.images,
      })
      .from(roomTypes)
      .where(and(gte(roomTypes.maxGuests, guests), eq(roomTypes.isActive, true))),
    db
      .select({
        roomTypeId: rooms.roomTypeId,
        total: sql<number>`count(*)::int`,
        maintenance: sql<number>`count(*) filter (where ${rooms.status} = 'MAINTENANCE')::int`,
      })
      .from(rooms)
      .groupBy(rooms.roomTypeId),
    db
      .select({
        roomTypeId: bookings.roomTypeId,
        checkInDate: bookings.checkInDate,
        checkOutDate: bookings.checkOutDate,
        status: bookings.status,
        expiresAt: bookings.expiresAt,
      })
      .from(bookings)
      .where(
        and(
          lt(bookings.checkInDate, checkOutDate),
          gt(bookings.checkOutDate, checkInDate),
          or(
            eq(bookings.status, 'CONFIRMED'),
            eq(bookings.status, 'CHECKED_IN'),
            and(eq(bookings.status, 'PENDING_PAYMENT'), gt(bookings.expiresAt, now))
          )
        )
      ),
  ]);

  if (types.length === 0) return [];

  const countByType = new Map(roomCounts.map((r) => [r.roomTypeId, r]));

  return types.map((rt) => {
    const counts = countByType.get(rt.id) ?? { total: 0, maintenance: 0 };
    const typeBookings = overlapping.filter((b) => b.roomTypeId === rt.id);
    const availableRooms = computeMinAvailableRooms(
      counts.total,
      counts.maintenance,
      typeBookings,
      checkInDate,
      checkOutDate,
      now
    );

    return {
      id: rt.id,
      slug: rt.slug,
      name: rt.name,
      category: rt.category,
      description: rt.description,
      baseRateCents: rt.baseRateCents,
      sizeSqm: rt.sizeSqm,
      bedType: rt.bedType,
      maxGuests: rt.maxGuests,
      amenities: rt.amenities,
      images: rt.images,
      availableRooms,
      nightsCount,
      totalAmountCents: rt.baseRateCents * nightsCount,
    };
  });
}
