'use client';

import { ExternalLink, MessageSquare, ShieldCheck, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useLanguage } from '@/lib/i18n';

export interface RoomReviewRow {
  id: number;
  guestName: string;
  stayType: string;
  stayDate: string;
  rating: number;
  cleanlinessScore: number;
  comfortScore: number;
  staffScore: number;
  locationScore: number;
  quote: string;
  quoteEn?: string;
  isVerified: boolean;
}

interface RoomReviewsSectionProps {
  roomName: string;
  reviews: RoomReviewRow[];
  googleReviewUrl?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function RoomReviewsSection({
  roomName,
  reviews,
  googleReviewUrl,
}: RoomReviewsSectionProps) {
  const { locale, t } = useLanguage();

  const totalCount = reviews.length;
  const avg = (getter: (r: RoomReviewRow) => number) =>
    totalCount > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + getter(r), 0) / totalCount).toFixed(1),
        )
      : 0;

  const overallScore = avg((r) => r.rating);
  const categoryScores = [
    { label: t.detail.cleanliness, score: avg((r) => r.cleanlinessScore) },
    { label: t.detail.comfort, score: avg((r) => r.comfortScore) },
    { label: t.detail.staffService, score: avg((r) => r.staffScore) },
    { label: t.detail.locationScore, score: avg((r) => r.locationScore) },
  ];

  return (
    <section className="space-y-6 border-t border-border pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t.detail.reviewsEyebrow}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">
            {t.detail.reviewsTitle}
          </h2>
        </div>

        <a
          href={
            googleReviewUrl ||
            'https://www.google.com/maps/search/?api=1&query=Hotel+Paradise+Sidareja+Cilacap'
          }
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          {t.detail.readGoogleReviews}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {totalCount === 0 ? (
        <Card className="border-border bg-white shadow-2xs">
          <CardContent className="flex flex-col items-center justify-center gap-2 p-8 text-center">
            <MessageSquare className="h-7 w-7 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              {locale === 'id'
                ? `Belum ada ulasan terverifikasi untuk ${roomName}.`
                : `No verified guest reviews yet for ${roomName}.`}
            </p>
            <p className="text-xs text-muted-foreground">
              {locale === 'id'
                ? 'Ulasan tamu yang menginap akan tampil di sini setelah verifikasi.'
                : 'Verified guest reviews will appear here after check-out.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Rating Summary & 2x2 Category Breakdown */}
          <Card className="border-border bg-white shadow-xs">
            <CardContent className="grid grid-cols-1 gap-6 p-6 md:grid-cols-12 md:items-center">
              <div className="flex items-center gap-4 md:col-span-5">
                <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-[var(--brand-accent)] text-white">
                  <span className="font-mono text-2xl font-bold leading-none">
                    {overallScore.toFixed(1)}
                  </span>
                  <span className="mt-1 font-mono text-[10px] text-white/80">
                    / 5.0
                  </span>
                </div>
                <div>
                  <p className="font-serif text-xl font-semibold text-foreground">
                    {t.detail.reviewsScoreLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {locale === 'id'
                      ? `Berdasarkan ${totalCount} ulasan tamu terverifikasi`
                      : `Based on ${totalCount} verified guest ${totalCount === 1 ? 'review' : 'reviews'}`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 md:col-span-7">
                {categoryScores.map((cat) => (
                  <div key={cat.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">{cat.label}</span>
                      <span className="font-mono font-semibold text-primary">
                        {cat.score.toFixed(1)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-[var(--brand-accent)]"
                        style={{ width: `${(cat.score / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Verified Guest Review Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {reviews.map((rev) => (
              <Card key={rev.id} className="border-border bg-white shadow-2xs">
                <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="h-3.5 w-3.5 fill-current"
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      {rev.isVerified && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-emerald-200 bg-emerald-50 text-[10px] font-medium text-emerald-800"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {t.detail.verifiedStay}
                        </Badge>
                      )}
                    </div>

                    <p className="text-xs leading-6 text-foreground/90">
                      &ldquo;
                      {locale === 'id' ? rev.quote : rev.quoteEn || rev.quote}
                      &rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-3 border-t border-border pt-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-primary">
                      {getInitials(rev.guestName)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {rev.guestName}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {rev.stayType} · {rev.stayDate}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
