'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Film,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useLanguage } from '@/lib/i18n';
import { getThemeTokens, type ThemePreset } from '@/lib/themes';

interface SocialHighlight {
  id: number;
  platform: 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE';
  title: string;
  postUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  caption: string;
}

interface ReelCardItem {
  key: string;
  platform: 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE';
  title: string;
  tag: string;
  caption: string;
  coverImage: string;
  postUrl: string;
  embedUrl: string;
}

interface SocialHighlightsSectionProps {
  themePreset?: ThemePreset;
}

function getYoutubeThumbnail(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const shortsMatch = parsed.pathname.match(/\/shorts\/([^/?]+)/);
      if (shortsMatch?.[1]) {
        return `https://img.youtube.com/vi/${shortsMatch[1]}/hqdefault.jpg`;
      }
      const embedMatch = parsed.pathname.match(/\/embed\/([^/?]+)/);
      if (embedMatch?.[1]) {
        return `https://img.youtube.com/vi/${embedMatch[1]}/hqdefault.jpg`;
      }
      const v = parsed.searchParams.get('v');
      return v ? `https://img.youtube.com/vi/${v}/hqdefault.jpg` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function SocialHighlightsSection({
  themePreset,
}: SocialHighlightsSectionProps) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<SocialHighlight[]>([]);
  const [activeReel, setActiveReel] = useState<ReelCardItem | null>(null);
  const tokens = getThemeTokens(themePreset);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/social-highlights', { cache: 'no-store' });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setHighlights(json.highlights ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load social highlights.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/social-highlights', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setHighlights(json.highlights ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load social highlights.',
      );
    } finally {
      setLoading(false);
    }
  }

  if (!loading && !error && highlights.length === 0) {
    return null;
  }

  const cards: ReelCardItem[] = highlights.slice(0, 4).map((dbItem) => {
    const resolvedCover =
      dbItem.thumbnailUrl ||
      (dbItem.platform === 'YOUTUBE' ? getYoutubeThumbnail(dbItem.postUrl) : null) ||
      '/images/paradise/ballroom.jpg';

    return {
      key: `db-${dbItem.id}`,
      platform: dbItem.platform,
      title: dbItem.title,
      tag: dbItem.platform,
      caption: dbItem.caption,
      coverImage: resolvedCover,
      postUrl: dbItem.postUrl,
      embedUrl: dbItem.embedUrl,
    };
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-[0.2em] ${tokens.textSecondary}`}
          >
            {t.homeSections.socialEyebrow}
          </p>
          <h2 className={`mt-1 font-serif text-3xl font-semibold ${tokens.textPrimary}`}>
            {t.homeSections.socialTitle}
          </h2>
        </div>
        <a
          href="https://www.instagram.com/paradise_sidareja/"
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium ${tokens.surfaceBorder} ${tokens.textPrimary} hover:opacity-80`}
        >
          Follow @paradise_sidareja
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {loading && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`aspect-[9/16] animate-pulse rounded-2xl border ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-1 rounded border border-red-300 bg-white px-3 py-1 font-medium"
          >
            <RefreshCw className="h-3 w-3" />
            {t.rooms.retry}
          </button>
        </div>
      )}

      {!loading && !error && cards.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          {cards.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => setActiveReel(card)}
              className={`group relative aspect-[9/16] overflow-hidden rounded-2xl border text-left shadow-xs transition duration-300 hover:-translate-y-1 hover:shadow-lg ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.coverImage}
                alt={card.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/15" />

              <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-stone-900">
                  {card.tag}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur-sm transition group-hover:scale-110 group-hover:bg-white group-hover:text-stone-900">
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </span>
              </div>

              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="font-serif text-lg font-semibold leading-snug">
                  {card.title}
                </p>
                {card.caption && (
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/80">
                    {card.caption}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={Boolean(activeReel)} onOpenChange={(open) => !open && setActiveReel(null)}>
        <DialogContent className="sm:max-w-md">
          {activeReel && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-serif text-xl">
                  <Film className="h-4 w-4 text-primary" />
                  {activeReel.title}
                </DialogTitle>
                <DialogDescription>{activeReel.caption}</DialogDescription>
              </DialogHeader>

              <div className="aspect-[9/14] w-full overflow-hidden rounded-xl border border-border bg-black">
                <iframe
                  src={activeReel.embedUrl}
                  title={activeReel.title}
                  className="h-full w-full border-0"
                  allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div className="flex justify-end">
                <a
                  href={activeReel.postUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                >
                  Open on {activeReel.platform}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
