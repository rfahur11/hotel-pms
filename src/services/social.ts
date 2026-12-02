import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, socialHighlights } from '@/db/schema';
import { cachedPublicQuery } from '@/lib/cache';
import { NotFoundError, ValidationError } from '@/lib/errors';

export const SOCIAL_PLATFORMS = ['INSTAGRAM', 'TIKTOK', 'YOUTUBE'] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

/**
 * Validates and converts an official Instagram, TikTok, or YouTube URL
 * into a safe HTTPS embed URL. Prevents javascript: XSS and arbitrary iframe injection.
 */
export function buildOfficialEmbedUrl(
  platform: SocialPlatform,
  rawUrl: string
): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new ValidationError('Invalid URL format.');
  }

  if (parsed.protocol !== 'https:') {
    throw new ValidationError('Social video URL must use HTTPS.');
  }

  const host = parsed.hostname.toLowerCase();

  if (platform === 'INSTAGRAM') {
    if (host !== 'instagram.com' && host !== 'www.instagram.com') {
      throw new ValidationError('Instagram URL must be from instagram.com.');
    }
    const match = parsed.pathname.match(/^\/(reel|p|tv)\/([A-Za-z0-9_-]+)/);
    if (!match) {
      throw new ValidationError(
        'Instagram URL must point to a Reel or Post (/reel/<id> or /p/<id>).'
      );
    }
    return `https://www.instagram.com/${match[1]}/${match[2]}/embed`;
  }

  if (platform === 'TIKTOK') {
    if (host !== 'tiktok.com' && host !== 'www.tiktok.com') {
      throw new ValidationError('TikTok URL must be from tiktok.com.');
    }
    const match = parsed.pathname.match(/\/video\/(\d+)/);
    if (!match) {
      throw new ValidationError(
        'TikTok URL must point to a video (/video/<id>).'
      );
    }
    return `https://www.tiktok.com/embed/v2/${match[1]}`;
  }

  // YOUTUBE
  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (!id || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      throw new ValidationError('Invalid youtu.be video ID.');
    }
    return `https://www.youtube.com/embed/${id}`;
  }

  if (host === 'youtube.com' || host === 'www.youtube.com') {
    const shortsMatch = parsed.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{6,20})/);
    const vParam = parsed.searchParams.get('v');
    const videoId = shortsMatch?.[1] ?? vParam;
    if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
      throw new ValidationError(
        'YouTube URL must include ?v=<id> or /shorts/<id>.'
      );
    }
    return `https://www.youtube.com/embed/${videoId}`;
  }

  throw new ValidationError('YouTube URL must be from youtube.com or youtu.be.');
}

export function sanitizeSocialPostUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  const trackingKeys = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'igsh',
    'igshid',
    'fbclid',
    'si',
  ];
  for (const key of trackingKeys) {
    parsed.searchParams.delete(key);
  }
  return parsed.toString();
}

export const createSocialHighlightSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS),
  title: z.string().trim().min(2).max(120),
  postUrl: z.string().trim().url().max(500),
  thumbnailUrl: z.string().trim().max(500).default(''),
  caption: z.string().trim().max(240).default(''),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

const listSocialHighlightsCached = cachedPublicQuery(
  ['social-highlights'],
  async () =>
    db
      .select()
      .from(socialHighlights)
      .orderBy(asc(socialHighlights.sortOrder), asc(socialHighlights.id))
);

export async function listSocialHighlights() {
  return listSocialHighlightsCached();
}

export async function createSocialHighlight(
  rawInput: unknown,
  actorUserId: number
) {
  const parsed = createSocialHighlightSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }
  const input = parsed.data;
  const cleanPostUrl = sanitizeSocialPostUrl(input.postUrl);
  const embedUrl = buildOfficialEmbedUrl(input.platform, cleanPostUrl);

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(socialHighlights)
      .values({
        platform: input.platform,
        title: input.title,
        postUrl: cleanPostUrl,
        embedUrl,
        thumbnailUrl: input.thumbnailUrl,
        caption: input.caption,
        sortOrder: input.sortOrder,
      })
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'SOCIAL_HIGHLIGHT_CREATED',
      entityType: 'social_highlight',
      entityId: String(created.id),
      metadata: {
        platform: created.platform,
        title: created.title,
        postUrl: created.postUrl,
      },
    });

    return created;
  });
}

export const updateSocialHighlightSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS).optional(),
  title: z.string().trim().min(2).max(120).optional(),
  postUrl: z.string().trim().url().max(500).optional(),
  thumbnailUrl: z.string().trim().max(500).optional(),
  caption: z.string().trim().max(240).optional(),
});

export async function updateSocialHighlight(
  id: number,
  rawInput: unknown,
  actorUserId: number
) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid highlight id.');
  }
  const parsed = updateSocialHighlightSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }

  const [existing] = await db
    .select()
    .from(socialHighlights)
    .where(eq(socialHighlights.id, id))
    .limit(1);

  if (!existing) {
    throw new NotFoundError('Social highlight not found.');
  }

  const nextPlatform = parsed.data.platform ?? existing.platform;
  const nextPostUrl = parsed.data.postUrl
    ? sanitizeSocialPostUrl(parsed.data.postUrl)
    : existing.postUrl;
  const nextEmbedUrl = buildOfficialEmbedUrl(nextPlatform, nextPostUrl);

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(socialHighlights)
      .set({
        platform: nextPlatform,
        title: parsed.data.title ?? existing.title,
        postUrl: nextPostUrl,
        embedUrl: nextEmbedUrl,
        thumbnailUrl: parsed.data.thumbnailUrl ?? existing.thumbnailUrl,
        caption: parsed.data.caption ?? existing.caption,
      })
      .where(eq(socialHighlights.id, id))
      .returning();

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'SOCIAL_HIGHLIGHT_UPDATED',
      entityType: 'social_highlight',
      entityId: String(updated.id),
      metadata: {
        platform: updated.platform,
        title: updated.title,
        postUrl: updated.postUrl,
      },
    });

    return updated;
  });
}

export async function deleteSocialHighlight(id: number, actorUserId: number) {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError('Invalid highlight id.');
  }

  return db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(socialHighlights)
      .where(eq(socialHighlights.id, id))
      .returning();

    if (!deleted) {
      throw new NotFoundError(`Social highlight ${id} not found.`);
    }

    await tx.insert(auditLogs).values({
      actorUserId,
      action: 'SOCIAL_HIGHLIGHT_DELETED',
      entityType: 'social_highlight',
      entityId: String(id),
      metadata: { title: deleted.title },
    });

    return deleted;
  });
}
