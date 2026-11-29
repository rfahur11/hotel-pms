import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, roomTypes } from '@/db/schema';
import { ConflictError, NotFoundError, ValidationError } from '@/lib/errors';

export const ROOM_CATEGORIES = [
  'Standard & Deluxe',
  'Suites',
  'Family',
] as const;

export const roomTypeInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  category: z.enum(ROOM_CATEGORIES),
  description: z.string().trim().min(4).max(600),
  baseRateCents: z.number().int().positive(),
  sizeSqm: z.number().int().min(8).max(500),
  bedType: z.string().trim().min(2).max(80),
  maxGuests: z.number().int().min(1).max(12),
  amenities: z.array(z.string().trim().min(1).max(60)).default([]),
  images: z.array(z.string().trim().min(1).max(500)).default([]),
  isActive: z.boolean().default(true),
});

export async function listAllRoomTypes() {
  return db.select().from(roomTypes).orderBy(asc(roomTypes.baseRateCents));
}

export async function createRoomType(rawInput: unknown, actorUserId: number) {
  const parsed = roomTypeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  const [existing] = await db
    .select({ id: roomTypes.id })
    .from(roomTypes)
    .where(eq(roomTypes.slug, input.slug));
  if (existing) {
    throw new ConflictError(`Room type slug "${input.slug}" already exists.`);
  }

  return db.transaction(async (tx) => {
    const [created] = await tx.insert(roomTypes).values(input).returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'ROOM_TYPE_CREATED',
      entityType: 'room_type',
      entityId: String(created.id),
      metadata: { slug: created.slug, name: created.name, rate: created.baseRateCents },
    });

    return created;
  });
}

export async function updateRoomType(
  id: number,
  rawInput: unknown,
  actorUserId: number
) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid room type id.');
  }
  const parsed = roomTypeInputSchema.partial().safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(roomTypes)
      .where(eq(roomTypes.id, id));

    if (!existing) {
      throw new NotFoundError(`Room type ${id} not found.`);
    }

    const [updated] = await tx
      .update(roomTypes)
      .set(input)
      .where(eq(roomTypes.id, id))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'ROOM_TYPE_UPDATED',
      entityType: 'room_type',
      entityId: String(id),
      metadata: { slug: updated.slug, isActive: updated.isActive, rate: updated.baseRateCents },
    });

    return updated;
  });
}
