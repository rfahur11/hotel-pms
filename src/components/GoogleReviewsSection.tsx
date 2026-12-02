'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, MessageSquareQuote, ShieldCheck, Star } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { getThemeTokens, type ThemePreset } from '@/lib/themes';

interface CachedGoogleReview {
  authorName: string;
  rating: number;
  text: string;
  relativeTimeDescription: string;
  publishTime: string;
}

interface CuratedReview {
  id: number;
  guestName: string;
  rating: number;
  commentId: string;
  commentEn: string;
  visitDate: string;
  source: 'GOOGLE' | 'DIRECT';
}

interface ReviewsApiResponse {
  googleReviewUrl: string;
  googleRating: number;
  googleTotalReviews: number;
  cachedGoogleReviews: CachedGoogleReview[];
  curatedReviews: CuratedReview[];
}

export function GoogleReviewsSection({
  themePreset,
}: {
  themePreset?: ThemePreset;
}) {
  const { locale } = useLanguage();
  const isId = locale === 'id';
  const tokens = getThemeTokens(themePreset);

  const [data, setData] = useState<ReviewsApiResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/reviews');
        if (!res.ok) return;
        const json = (await res.json()) as ReviewsApiResponse;
        if (!cancelled) setData(json);
      } catch {
        // Non-blocking section; keep clean state if transient failure
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data) {
    return (
      <section aria-label="Guest Reviews" className="space-y-6">
        <div className="h-56 animate-pulse rounded-2xl border border-stone-200 bg-white/60" />
      </section>
    );
  }

  const hasSyncedGoogle = data.cachedGoogleReviews.length > 0;
  const displayCards = hasSyncedGoogle
    ? data.cachedGoogleReviews.slice(0, 3).map((r, idx) => ({
        key: `g-${idx}`,
        author: r.authorName,
        rating: r.rating,
        quote: r.text,
        meta: r.relativeTimeDescription || 'Google',
        isGoogle: true,
      }))
    : data.curatedReviews.slice(0, 3).map((r) => ({
        key: `c-${r.id}`,
        author: r.guestName,
        rating: r.rating,
        quote: isId ? r.commentId : r.commentEn || r.commentId,
        meta: r.visitDate,
        isGoogle: r.source === 'GOOGLE',
      }));

  if (displayCards.length === 0) return null;

  return (
    <section id="reviews" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-semibold uppercase tracking-[0.2em] ${tokens.textSecondary}`}
            >
              {isId ? 'ULASAN TAMU TERVERIFIKASI' : 'VERIFIED GUEST REVIEWS'}
            </span>
          </div>
          <h2 className={`font-serif text-3xl font-semibold ${tokens.textPrimary}`}>
            {isId
              ? 'Kata Tamu Tentang Pengalaman Menginap'
              : 'What Our Guests Say'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
          >
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="h-4 w-4 fill-current" />
              <span className={`font-mono text-sm font-bold ${tokens.textPrimary}`}>
                {data.googleRating.toFixed(1)}
              </span>
            </div>
            <span className={`text-xs ${tokens.textSecondary}`}>
              ({data.googleTotalReviews}{' '}
              {isId ? 'ulasan' : 'reviews'})
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              <ShieldCheck className="h-3 w-3" />
              Google Verified
            </span>
          </div>

          {data.googleReviewUrl && (
            <a
              href={data.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition ${tokens.primaryBtn}`}
            >
              {isId ? 'Tulis Ulasan' : 'Write a Review'}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {displayCards.map((card) => (
          <article
            key={card.key}
            className={`flex min-h-[190px] flex-col justify-between rounded-2xl border p-6 shadow-2xs transition hover:-translate-y-0.5 ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: Math.min(5, Math.max(1, card.rating)) }).map(
                    (_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    )
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  <MessageSquareQuote className="h-3 w-3" />
                  {card.isGoogle ? 'Google' : isId ? 'Tamu Langsung' : 'Direct Stay'}
                </span>
              </div>
              <p className={`text-xs leading-6 ${tokens.textSecondary}`}>
                &ldquo;{card.quote}&rdquo;
              </p>
            </div>

            <div className={`mt-5 flex items-center justify-between border-t pt-3 text-xs ${tokens.surfaceBorder}`}>
              <span className={`font-semibold ${tokens.textPrimary}`}>
                {card.author}
              </span>
              <span className={`text-[11px] ${tokens.textSecondary}`}>
                {card.meta}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
