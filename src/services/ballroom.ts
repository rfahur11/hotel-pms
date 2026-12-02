import { asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import {
  auditLogs,
  ballroomInquiries,
  ballroomPackages,
  ballroomProfile,
} from '@/db/schema';
import { cachedPublicQuery } from '@/lib/cache';
import { ConflictError, NotFoundError, ValidationError } from '@/lib/errors';

export const ballroomGallerySlotSchema = z.object({
  url: z.string().trim().min(1, 'Image URL is required').max(500),
  titleId: z.string().trim().min(1).max(140),
  titleEn: z.string().trim().min(1).max(140),
  captionId: z.string().trim().max(200).default(''),
  captionEn: z.string().trim().max(200).default(''),
});

export const ballroomSeatingLayoutSchema = z.object({
  key: z.string().trim().min(1).max(40),
  nameId: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  capacityId: z.string().trim().min(1).max(60),
  capacityEn: z.string().trim().min(1).max(60),
  detailId: z.string().trim().min(1).max(300),
  detailEn: z.string().trim().min(1).max(300),
});

export const updateBallroomProfileSchema = z.object({
  galleryImages: z.array(ballroomGallerySlotSchema).min(1).max(5),
  totalArea: z.string().trim().min(1).max(40),
  ceilingHeight: z.string().trim().min(1).max(40),
  parkingCapacity: z.string().trim().min(1).max(40),
  stageSoundSpec: z.string().trim().min(1).max(80),
  wifiSpec: z.string().trim().min(1).max(80),
  virtualTourUrl: z.string().trim().max(500).default(''),
  seatingLayouts: z.array(ballroomSeatingLayoutSchema).min(1).max(8),
});

export const ballroomPackageInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  eventType: z.string().trim().min(1).max(60),
  badgeId: z.string().trim().max(60).default(''),
  badgeEn: z.string().trim().max(60).default(''),
  titleId: z.string().trim().min(2).max(140),
  titleEn: z.string().trim().min(2).max(140),
  subtitleId: z.string().trim().max(240).default(''),
  subtitleEn: z.string().trim().max(240).default(''),
  inclusionsId: z.array(z.string().trim().min(1).max(200)).default([]),
  inclusionsEn: z.array(z.string().trim().min(1).max(200)).default([]),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const createBallroomInquirySchema = z.object({
  eventType: z.string().trim().min(1).max(60),
  preferredDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Preferred date must be YYYY-MM-DD'),
  guestCount: z.coerce.number().int().min(10).max(2000),
  contactName: z.string().trim().min(2).max(120),
  whatsappNumber: z.string().trim().min(8).max(32),
  notes: z.string().trim().max(1000).default(''),
});

export const updateBallroomInquiryStatusSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'CONFIRMED', 'CANCELLED']),
});

const getBallroomProfileCached = cachedPublicQuery(
  ['ballroom-profile'],
  async () => {
    const [profile] = await db
      .select()
      .from(ballroomProfile)
      .where(eq(ballroomProfile.id, 1));
    return profile ?? null;
  }
);

export async function getBallroomProfile() {
  return getBallroomProfileCached();
}

export async function updateBallroomProfile(
  rawInput: unknown,
  actorUserId: number
) {
  const parsed = updateBallroomProfileSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .insert(ballroomProfile)
      .values({
        id: 1,
        ...input,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: ballroomProfile.id,
        set: {
          ...input,
          updatedAt: new Date(),
        },
      })
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'BALLROOM_PROFILE_UPDATED',
      entityType: 'ballroom_profile',
      entityId: '1',
      metadata: {
        totalArea: updated.totalArea,
        galleryCount: updated.galleryImages.length,
        layoutsCount: updated.seatingLayouts.length,
      },
    });

    return updated;
  });
}

const listActiveBallroomPackagesCached = cachedPublicQuery(
  ['ballroom-packages-active'],
  async () =>
    db
      .select()
      .from(ballroomPackages)
      .where(eq(ballroomPackages.isActive, true))
      .orderBy(asc(ballroomPackages.sortOrder), asc(ballroomPackages.id))
);

export async function listBallroomPackages(activeOnly = false) {
  if (activeOnly) {
    return listActiveBallroomPackagesCached();
  }

  return db
    .select()
    .from(ballroomPackages)
    .orderBy(asc(ballroomPackages.sortOrder), asc(ballroomPackages.id));
}

export async function createBallroomPackage(
  rawInput: unknown,
  actorUserId: number
) {
  const parsed = ballroomPackageInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  const [dup] = await db
    .select({ id: ballroomPackages.id })
    .from(ballroomPackages)
    .where(eq(ballroomPackages.slug, input.slug));
  if (dup) {
    throw new ConflictError(`Ballroom package slug "${input.slug}" already exists.`);
  }

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(ballroomPackages)
      .values({ ...input, updatedAt: new Date() })
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'BALLROOM_PACKAGE_CREATED',
      entityType: 'ballroom_package',
      entityId: String(created.id),
      metadata: { slug: created.slug, titleEn: created.titleEn },
    });

    return created;
  });
}

export async function updateBallroomPackage(
  id: number,
  rawInput: unknown,
  actorUserId: number
) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid ballroom package id.');
  }
  const parsed = ballroomPackageInputSchema.partial().safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(ballroomPackages)
      .where(eq(ballroomPackages.id, id));
    if (!existing) {
      throw new NotFoundError(`Ballroom package ${id} not found.`);
    }

    const [updated] = await tx
      .update(ballroomPackages)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(ballroomPackages.id, id))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'BALLROOM_PACKAGE_UPDATED',
      entityType: 'ballroom_package',
      entityId: String(id),
      metadata: { slug: updated.slug, isActive: updated.isActive },
    });

    return updated;
  });
}

export async function deleteBallroomPackage(id: number, actorUserId: number) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid ballroom package id.');
  }

  return db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(ballroomPackages)
      .where(eq(ballroomPackages.id, id))
      .returning();
    if (!deleted) {
      throw new NotFoundError(`Ballroom package ${id} not found.`);
    }

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'BALLROOM_PACKAGE_DELETED',
      entityType: 'ballroom_package',
      entityId: String(id),
      metadata: { slug: deleted.slug },
    });

    return deleted;
  });
}

export async function createBallroomInquiry(rawInput: unknown) {
  const parsed = createBallroomInquirySchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;

  const [created] = await db
    .insert(ballroomInquiries)
    .values({
      ...input,
      status: 'NEW',
      updatedAt: new Date(),
    })
    .returning();

  return created;
}

export async function listBallroomInquiries() {
  return db
    .select()
    .from(ballroomInquiries)
    .orderBy(desc(ballroomInquiries.createdAt), desc(ballroomInquiries.id));
}

export async function updateBallroomInquiryStatus(
  id: number,
  rawInput: unknown,
  actorUserId: number
) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid inquiry id.');
  }
  const parsed = updateBallroomInquiryStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(ballroomInquiries)
      .where(eq(ballroomInquiries.id, id));
    if (!existing) {
      throw new NotFoundError(`Ballroom inquiry ${id} not found.`);
    }

    const [updated] = await tx
      .update(ballroomInquiries)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(ballroomInquiries.id, id))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'BALLROOM_INQUIRY_STATUS_UPDATED',
      entityType: 'ballroom_inquiry',
      entityId: String(id),
      metadata: { from: existing.status, to: updated.status },
    });

    return updated;
  });
}
