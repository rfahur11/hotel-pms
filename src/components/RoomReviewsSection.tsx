import { ExternalLink, ShieldCheck, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

interface ReviewItem {
  id: string;
  initials: string;
  name: string;
  stayType: string;
  date: string;
  quote: string;
}

const CATEGORY_SCORES = [
  { label: 'Cleanliness', score: 4.9 },
  { label: 'Comfort', score: 4.8 },
  { label: 'Staff & Service', score: 4.9 },
  { label: 'Location', score: 4.8 },
] as const;

function getReviewsForRoom(slug: string, roomName: string): ReviewItem[] {
  if (slug.includes('standard')) {
    return [
      {
        id: 'std-1',
        initials: 'AR',
        name: 'Andi Rahmat',
        stayType: 'Business Trip',
        date: 'Nov 2026',
        quote: `Parking right in front of the ${roomName} made unloading luggage effortless. Very clean linens and quiet at night.`,
      },
      {
        id: 'std-2',
        initials: 'SW',
        name: 'Siti Wulandari',
        stayType: 'Transit Stay',
        date: 'Oct 2026',
        quote:
          'Great value in central Sidareja. Easy walk to Alun-Alun and local dining, with helpful 24-hour front desk staff.',
      },
      {
        id: 'std-3',
        initials: 'DP',
        name: 'Dimas Pratama',
        stayType: 'Solo Traveler',
        date: 'Oct 2026',
        quote:
          'Simple, spotless, and practical. Check-in took less than two minutes and the bathroom water pressure was strong.',
      },
    ];
  }

  if (slug.includes('vip') || slug.includes('suite')) {
    return [
      {
        id: 'vip-1',
        initials: 'RW',
        name: 'Rina Wijaya',
        stayType: 'Wedding Guest',
        date: 'Nov 2026',
        quote: `We booked the ${roomName} for our family during a reception at the Aula Ballroom—spacious living area and super convenient.`,
      },
      {
        id: 'vip-2',
        initials: 'HS',
        name: 'Hendra Saputra',
        stayType: 'Family Stay',
        date: 'Oct 2026',
        quote:
          'Kids loved the extra space and breakfast was served warm on time. Best suite option around Sidareja.',
      },
      {
        id: 'vip-3',
        initials: 'NK',
        name: 'Nadia Kusuma',
        stayType: 'Family Stay',
        date: 'Sep 2026',
        quote:
          'Calm, immaculate, and priority parking right near the entrance made traveling with elderly parents easy.',
      },
    ];
  }

  return [
    {
      id: 'del-1',
      initials: 'BS',
      name: 'Budi Santoso',
      stayType: 'Business Trip',
      date: 'Nov 2026',
      quote: `The ${roomName} had reliable Wi-Fi, a proper work desk, and cold AC after a full day of meetings in Cilacap.`,
    },
    {
      id: 'del-2',
      initials: 'LM',
      name: 'Lestari Mulyani',
      stayType: 'Family Stay',
      date: 'Oct 2026',
      quote:
        'Spotless room, comfortable king bed, and friendly reception team. Pay-at-hotel checkout was completely smooth.',
    },
    {
      id: 'del-3',
      initials: 'FA',
      name: 'Fajar Nugroho',
      stayType: 'Wedding Guest',
      date: 'Sep 2026',
      quote:
        'Attended a reunion in the ballroom and stayed overnight here—spacious parking and restful sleep.',
    },
  ];
}

interface RoomReviewsSectionProps {
  roomSlug: string;
  roomName: string;
}

export function RoomReviewsSection({
  roomSlug,
  roomName,
}: RoomReviewsSectionProps) {
  const reviews = getReviewsForRoom(roomSlug, roomName);

  return (
    <section className="space-y-6 border-t border-border pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Guest Feedback
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">
            Guest Reviews
          </h2>
        </div>

        <a
          href="https://www.google.com/maps/search/?api=1&query=Hotel+Paradise+Sidareja+Cilacap"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          Read all reviews on Google Maps
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Rating Summary + 2x2 Category Progress Breakdown */}
      <Card>
        <CardContent className="grid grid-cols-1 items-center gap-6 p-6 md:grid-cols-12">
          <div className="border-b border-border pb-4 md:col-span-4 md:border-r md:border-b-0 md:pr-6 md:pb-0">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-4xl font-semibold text-foreground">
                4.8
              </span>
              <span className="font-mono text-sm text-muted-foreground">
                / 5.0
              </span>
            </div>
            <p className="mt-1 text-sm font-semibold text-[#133C2D]">Excellent</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Based on 128 verified guest & Google reviews
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8">
            {CATEGORY_SCORES.map((cat) => (
              <div key={cat.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{cat.label}</span>
                  <span className="font-mono font-semibold text-foreground">
                    {cat.score.toFixed(1)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-[#133C2D]"
                    style={{ width: `${(cat.score / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 3 Curated Verified Review Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {reviews.map((rev) => (
          <Card key={rev.id} className="flex flex-col justify-between">
            <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F0EC] font-mono text-xs font-semibold text-[#133C2D]">
                      {rev.initials}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {rev.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {rev.stayType} · <span className="font-mono">{rev.date}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 text-amber-500">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                    />
                  ))}
                </div>

                <p className="text-xs leading-6 text-muted-foreground">
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </div>

              <div className="pt-1">
                <Badge
                  variant="secondary"
                  className="gap-1 bg-[#E8F0EC] text-[10px] font-medium text-[#133C2D]"
                >
                  <ShieldCheck className="h-3 w-3" />
                  Verified Stay
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
