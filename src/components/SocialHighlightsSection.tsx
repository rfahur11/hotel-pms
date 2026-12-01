'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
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
import { type ThemePreset } from '@/lib/themes';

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

export function SocialHighlightsSection(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _props: SocialHighlightsSectionProps,
) {
  const { locale, t } = useLanguage();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<SocialHighlight[]>([]);
  const [activeReel, setActiveReel] = useState<ReelCardItem | null>(null);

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

  const cards: ReelCardItem[] = highlights.map((dbItem) => {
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

  function scrollByCards(direction: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  return (
    <section className="w-full">
      <div className="relative overflow-hidden rounded-3xl border border-[#333835] bg-[#1E2220] p-6 sm:p-8 md:p-12">
        {/* Ambient Brand Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            background:
              'radial-gradient(circle at 75% 50%, var(--brand-accent), transparent 65%)',
          }}
        />
        {/* Subtle Matte Grain Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.7) 0.5px, transparent 0.5px)',
            backgroundSize: '4px 4px',
          }}
        />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Editorial Column */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D8C7A8]">
                {locale === 'id' ? 'GALERI VIDEO & SUASANA' : 'VIDEO GALLERY'}
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-tight text-[#FAF8F5] sm:text-4xl">
                {t.homeSections.socialTitle}
              </h2>
              <p className="max-w-md text-sm leading-7 text-[#B8B5AE]">
                {locale === 'id'
                  ? 'Jelajahi kamar VIP Suite, kemeriahan acara di Aula Ballroom, dan suasana keramahtamahan kami di jantung Sidareja.'
                  : 'Explore our VIP Suites, Aula Ballroom celebrations, and warm hospitality moments in the heart of Sidareja.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="https://www.instagram.com/paradise_sidareja/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#E6D8BE] px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-[#1C2420] shadow-sm transition hover:bg-[#EFE4CF]"
              >
                Follow @paradise_sidareja
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              {cards.length > 2 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous videos"
                    onClick={() => scrollByCards(-1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#FAF8F5] transition hover:bg-white/15"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next videos"
                    onClick={() => scrollByCards(1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#FAF8F5] transition hover:bg-white/15"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Video Spotlight Stage */}
          <div className="lg:col-span-7">
            {loading && (
              <div className="flex gap-5 overflow-hidden">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="aspect-[9/16] w-[240px] shrink-0 animate-pulse rounded-2xl bg-white/10 ring-1 ring-white/15 sm:w-[260px]"
                  />
                ))}
              </div>
            )}

            {!loading && error && (
              <div className="flex items-center justify-between rounded-xl border border-white/15 bg-black/30 p-4 text-xs text-[#FAF8F5]">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void reload()}
                  className="inline-flex items-center gap-1 rounded border border-white/20 bg-white/10 px-3 py-1 font-medium hover:bg-white/20"
                >
                  <RefreshCw className="h-3 w-3" />
                  {t.rooms.retry}
                </button>
              </div>
            )}

            {!loading && !error && cards.length > 0 && (
              <div
                ref={trackRef}
                className="-mx-2 flex snap-x snap-mandatory gap-5 overflow-x-auto px-2 pb-2 scroll-pl-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:px-0 lg:scroll-pl-0"
              >
                {cards.map((card) => (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => setActiveReel(card)}
                    className="group relative aspect-[9/16] w-[72vw] max-w-[270px] shrink-0 snap-start overflow-hidden rounded-2xl bg-black/40 text-left shadow-2xl ring-1 ring-white/15 transition duration-300 hover:-translate-y-1 sm:w-[260px]"
                  >
                    <Image
                      src={card.coverImage}
                      alt={card.title}
                      fill
                      sizes="(max-width: 640px) 72vw, 260px"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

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
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/85">
                          {card.caption}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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
