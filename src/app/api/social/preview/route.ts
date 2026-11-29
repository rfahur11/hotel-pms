import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireStaffRole } from '@/lib/auth';
import { ValidationError } from '@/lib/errors';
import { handleApiError } from '@/lib/http';
import {
  buildOfficialEmbedUrl,
  sanitizeSocialPostUrl,
  SOCIAL_PLATFORMS,
  type SocialPlatform,
} from '@/services/social';

const previewSchema = z.object({
  url: z.string().trim().url().max(500),
  platform: z.enum(SOCIAL_PLATFORMS).optional(),
});

function inferPlatform(rawUrl: string): SocialPlatform {
  const host = new URL(rawUrl).hostname.toLowerCase();
  if (host.includes('tiktok.com')) return 'TIKTOK';
  if (host.includes('youtube.com') || host.includes('youtu.be')) return 'YOUTUBE';
  return 'INSTAGRAM';
}

function extractYoutubeVideoId(cleanUrl: string): string | null {
  const parsed = new URL(cleanUrl);
  const host = parsed.hostname.toLowerCase();
  if (host === 'youtu.be') {
    return parsed.pathname.replace(/^\//, '').split('/')[0] || null;
  }
  const shortsMatch = parsed.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{6,20})/);
  if (shortsMatch?.[1]) return shortsMatch[1];
  return parsed.searchParams.get('v');
}

function extractMetaContent(html: string, property: string): string {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`,
    'i',
  );
  const match = html.match(regex);
  if (match?.[1]) return match[1];
  const reversed = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["']`,
    'i',
  );
  return html.match(reversed)?.[1] ?? '';
}

export async function POST(request: NextRequest) {
  try {
    await requireStaffRole(['ADMIN', 'FRONT_DESK'], request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Request body must be valid JSON.');
    }

    const parsed = previewSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
    }

    const cleanUrl = sanitizeSocialPostUrl(parsed.data.url);
    const platform = parsed.data.platform ?? inferPlatform(cleanUrl);

    // Validates official domain + HTTPS + video path format (prevents SSRF)
    buildOfficialEmbedUrl(platform, cleanUrl);

    if (platform === 'YOUTUBE') {
      const videoId = extractYoutubeVideoId(cleanUrl);
      if (!videoId) {
        throw new ValidationError('Unable to extract YouTube video ID.');
      }

      const maxRes = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
      const hqRes = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

      let thumbnailUrl = hqRes;
      try {
        const head = await fetch(maxRes, {
          method: 'HEAD',
          signal: AbortSignal.timeout(3000),
        });
        if (head.ok) {
          thumbnailUrl = maxRes;
        }
      } catch {
        thumbnailUrl = hqRes;
      }

      let suggestedTitle = '';
      try {
        const oembed = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(cleanUrl)}&format=json`,
          { signal: AbortSignal.timeout(3000) },
        );
        if (oembed.ok) {
          const json = (await oembed.json()) as { title?: string };
          if (typeof json.title === 'string') suggestedTitle = json.title;
        }
      } catch {
        // Optional title suggestion
      }

      return NextResponse.json({
        platform,
        cleanUrl,
        thumbnailUrl,
        suggestedTitle,
        blocked: false,
      });
    }

    if (platform === 'TIKTOK') {
      try {
        const oembed = await fetch(
          `https://www.tiktok.com/oembed?url=${encodeURIComponent(cleanUrl)}`,
          { signal: AbortSignal.timeout(4000) },
        );
        if (oembed.ok) {
          const json = (await oembed.json()) as {
            thumbnail_url?: string;
            title?: string;
          };
          if (json.thumbnail_url) {
            return NextResponse.json({
              platform,
              cleanUrl,
              thumbnailUrl: json.thumbnail_url,
              suggestedTitle: json.title ?? '',
              blocked: false,
            });
          }
        }
      } catch {
        // Fallback below
      }

      return NextResponse.json({
        platform,
        cleanUrl,
        thumbnailUrl: '/images/paradise/ballroom.jpg',
        suggestedTitle: '',
        blocked: true,
        message:
          'Auto-preview unavailable for this TikTok link — choose a hotel cover preset or paste a thumbnail URL below.',
      });
    }

    // INSTAGRAM: Attempt OpenGraph metadata extraction
    try {
      const res = await fetch(cleanUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const html = await res.text();
        const ogImage = extractMetaContent(html, 'og:image');
        const ogTitle = extractMetaContent(html, 'og:title');
        if (ogImage && ogImage.startsWith('https://')) {
          return NextResponse.json({
            platform,
            cleanUrl,
            thumbnailUrl: ogImage,
            suggestedTitle: ogTitle,
            blocked: false,
          });
        }
      }
    } catch {
      // Blocked or timed out
    }

    return NextResponse.json({
      platform,
      cleanUrl,
      thumbnailUrl: '/images/paradise/ballroom.jpg',
      suggestedTitle: '',
      blocked: true,
      message:
        'Auto-preview blocked by Instagram — choose a hotel cover preset or upload an image below',
    });
  } catch (err) {
    return handleApiError(err);
  }
}
