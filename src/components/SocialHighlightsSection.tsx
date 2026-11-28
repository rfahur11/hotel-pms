'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, ExternalLink, Film, RefreshCw } from 'lucide-react';
import { getThemeTokens, type ThemePreset } from '@/lib/themes';

interface SocialHighlight {
  id: number;
  platform: 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE';
  title: string;
  postUrl: string;
  embedUrl: string;
  caption: string;
}

interface SocialHighlightsSectionProps {
  themePreset?: ThemePreset;
}

export function SocialHighlightsSection({
  themePreset,
}: SocialHighlightsSectionProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<SocialHighlight[]>([]);
  const tokens = getThemeTokens(themePreset);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/social-highlights');
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setHighlights(json.highlights ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load social highlights.'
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
      const res = await fetch('/api/social-highlights');
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setHighlights(json.highlights ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load social highlights.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-widest ${tokens.textSecondary}`}
          >
            Social Media Highlights
          </p>
          <h2 className={`mt-1 text-2xl font-semibold ${tokens.textPrimary}`}>
            Reels & Video Tour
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
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-80 animate-pulse rounded-xl border ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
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
            Retry
          </button>
        </div>
      )}

      {!loading && !error && highlights.length === 0 && (
        <div
          className={`flex flex-col items-center justify-between gap-4 rounded-xl border p-6 sm:flex-row ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
        >
          <div className="flex items-center gap-3">
            <Film className={`h-6 w-6 ${tokens.textSecondary}`} />
            <div>
              <p className={`text-sm font-semibold ${tokens.textPrimary}`}>
                Watch room tours & event clips on Instagram
              </p>
              <p className={`text-xs ${tokens.textSecondary}`}>
                Staff can add official Reel, TikTok, or YouTube links from Staff PMS → Social Videos.
              </p>
            </div>
          </div>
          <a
            href="https://www.instagram.com/paradise_sidareja/"
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium ${tokens.primaryBtn}`}
          >
            Open @paradise_sidareja
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {!loading && !error && highlights.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {highlights.map((item) => (
            <article
              key={item.id}
              className={`flex flex-col justify-between overflow-hidden rounded-xl border ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
            >
              <div className="aspect-[9/12] w-full bg-stone-950/5">
                <iframe
                  src={item.embedUrl}
                  title={item.title}
                  loading="lazy"
                  allow="encrypted-media; picture-in-picture"
                  className="h-full w-full border-0"
                />
              </div>

              <div className={`border-t p-4 ${tokens.surfaceBorder}`}>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${tokens.chipBg}`}
                  >
                    {item.platform}
                  </span>
                  <a
                    href={item.postUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1 text-xs font-medium ${tokens.textSecondary} hover:opacity-80`}
                  >
                    Original
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <h3 className={`mt-2 text-sm font-semibold ${tokens.textPrimary}`}>
                  {item.title}
                </h3>
                {item.caption && (
                  <p className={`mt-1 text-xs ${tokens.textSecondary}`}>
                    {item.caption}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
