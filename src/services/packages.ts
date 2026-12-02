import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, featuredPackages } from '@/db/schema';
import { cachedPublicQuery } from '@/lib/cache';
import { NotFoundError, ValidationError } from '@/lib/errors';

export const featuredPackageInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  tag: z.string().trim().min(2).max(60),
  tagId: z.string().trim().max(60).default(''),
  title: z.string().trim().min(2).max(120),
  titleId: z.string().trim().max(120).default(''),
  description: z.string().trim().min(4).max(360),
  descriptionId: z.string().trim().max(360).default(''),
  highlight: z.string().trim().min(2).max(80),
  highlightId: z.string().trim().max(80).default(''),
  targetUrl: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((val) => val.startsWith('/'), 'Target URL must start with /'),
  ctaLabel: z.string().trim().min(2).max(40).default('Check Dates'),
  ctaLabelId: z.string().trim().max(40).default('Cek Tanggal'),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(99).default(0),
});

const listActiveFeaturedPackagesCached = cachedPublicQuery(
  ['active-featured-packages'],
  async () =>
    db
      .select()
      .from(featuredPackages)
      .where(eq(featuredPackages.isActive, true))
      .orderBy(asc(featuredPackages.sortOrder), asc(featuredPackages.id))
);

export async function listActiveFeaturedPackages() {
  return listActiveFeaturedPackagesCached();
}

export async function listAllFeaturedPackages() {
  return db
    .select()
    .from(featuredPackages)
    .orderBy(asc(featuredPackages.sortOrder), asc(featuredPackages.id));
}

export async function createFeaturedPackage(
  rawInput: unknown,
  actorUserId: number,
) {
  const parsed = featuredPackageInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;
  const resolvedSlug =
    input.slug ??
    (input.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || `bundle-${Date.now()}`);

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(featuredPackages)
      .values({ ...input, slug: resolvedSlug, updatedAt: new Date() })
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'FEATURED_PACKAGE_CREATED',
      entityType: 'featured_package',
      entityId: String(created.id),
      metadata: { title: created.title, targetUrl: created.targetUrl },
    });

    return created;
  });
}

export async function updateFeaturedPackage(
  id: number,
  rawInput: unknown,
  actorUserId: number,
) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid package id.');
  }
  const parsed = featuredPackageInputSchema.partial().safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(featuredPackages)
      .where(eq(featuredPackages.id, id));
    if (!existing) {
      throw new NotFoundError(`Featured package ${id} not found.`);
    }

    const [updated] = await tx
      .update(featuredPackages)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(featuredPackages.id, id))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'FEATURED_PACKAGE_UPDATED',
      entityType: 'featured_package',
      entityId: String(updated.id),
      metadata: { title: updated.title, isActive: updated.isActive },
    });

    return updated;
  });
}

export async function deleteFeaturedPackage(id: number, actorUserId: number) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid package id.');
  }

  return db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(featuredPackages)
      .where(eq(featuredPackages.id, id))
      .returning();
    if (!deleted) {
      throw new NotFoundError(`Featured package ${id} not found.`);
    }

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'FEATURED_PACKAGE_DELETED',
      entityType: 'featured_package',
      entityId: String(id),
      metadata: { title: deleted.title },
    });

    return deleted;
  });
}
