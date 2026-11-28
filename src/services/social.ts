import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, socialHighlights } from '@/db/schema';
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

export const createSocialHighlightSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS),
  title: z.string().trim().min(2).max(120),
  postUrl: z.string().trim().url().max(500),
  caption: z.string().trim().max(240).default(''),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export async function listSocialHighlights() {
  return db
    .select()
    .from(socialHighlights)
    .orderBy(asc(socialHighlights.sortOrder), asc(socialHighlights.id));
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
  const embedUrl = buildOfficialEmbedUrl(input.platform, input.postUrl);

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(socialHighlights)
      .values({
        platform: input.platform,
        title: input.title,
        postUrl: input.postUrl,
        embedUrl,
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
