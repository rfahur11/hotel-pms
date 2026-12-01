'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BedDouble, ChevronLeft, ChevronRight } from 'lucide-react';
import { Reveal } from '@/components/Reveal';
import { formatCurrencyIDR } from '@/lib/format';
import { useLanguage } from '@/lib/i18n';
import { buildRoomDetailHref } from '@/lib/room-catalog';
import { getThemeTokens, type ThemePreset } from '@/lib/themes';
import { cn } from '@/lib/utils';

export interface RoomTypeAvailabilityItem {
  id: number;
  slug: string;
  name: string;
  category?: string;
  description: string;
  baseRateCents: number;
  sizeSqm?: number;
  bedType?: string;
  maxGuests: number;
  amenities: string[];
  images?: string[];
  availableRooms: number;
  nightsCount: number;
  totalAmountCents: number;
}

type RoomFilter = 'ALL' | 'STANDARD_DELUXE' | 'SUITES' | 'FAMILY';

const FILTER_OPTIONS: { id: RoomFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'STANDARD_DELUXE', label: 'Standard & Deluxe' },
  { id: 'SUITES', label: 'Suites' },
  { id: 'FAMILY', label: 'Family' },
];

function matchesRoomFilter(rt: RoomTypeAvailabilityItem, filter: RoomFilter): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'STANDARD_DELUXE') {
    if (rt.category) return rt.category === 'Standard & Deluxe';
    return (
      rt.slug.includes('standard') ||
      rt.slug.includes('superior') ||
      rt.slug.includes('deluxe')
    );
  }
  if (filter === 'SUITES') {
    if (rt.category) return rt.category === 'Suites';
    return rt.slug.includes('suite');
  }
  if (filter === 'FAMILY') {
    if (rt.category) return rt.category === 'Family' || rt.maxGuests >= 3;
    return rt.maxGuests >= 3;
  }
  return true;
}

interface RoomsCarouselProps {
  roomTypes: RoomTypeAvailabilityItem[];
  checkIn: string;
  checkOut: string;
  totalGuests: number;
  themePreset?: ThemePreset;
}

export function RoomsCarousel({
  roomTypes,
  checkIn,
  checkOut,
  totalGuests,
  themePreset,
}: RoomsCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [filter, setFilter] = useState<RoomFilter>('ALL');
  const { t } = useLanguage();
  const tokens = getThemeTokens(themePreset);

  const filterLabels: Record<RoomFilter, string> = {
    ALL: t.rooms.all,
    STANDARD_DELUXE: t.rooms.standardDeluxe,
    SUITES: t.rooms.suites,
    FAMILY: t.rooms.family,
  };

  const filtered = roomTypes.filter((rt) => matchesRoomFilter(rt, filter));

  function scrollByCard(direction: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-[0.2em] ${tokens.textSecondary}`}
          >
            {t.rooms.eyebrow}
          </p>
          <h2 className={`mt-1 font-serif text-3xl font-semibold ${tokens.textPrimary}`}>
            {t.rooms.title}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <p className={`hidden font-mono text-xs sm:block ${tokens.textSecondary}`}>
            {checkIn && checkOut ? `${checkIn} → ${checkOut}` : t.rooms.selectDates}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous rooms"
              onClick={() => scrollByCard(-1)}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full border transition',
                tokens.surfaceBorder,
                tokens.surfaceBg,
                tokens.textPrimary,
                'hover:opacity-80'
              )}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next rooms"
              onClick={() => scrollByCard(1)}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full border transition',
                tokens.surfaceBorder,
                tokens.surfaceBg,
                tokens.textPrimary,
                'hover:opacity-80'
              )}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Link
            href={
              checkIn && checkOut
                ? `/rooms?checkIn=${checkIn}&checkOut=${checkOut}`
                : '/rooms'
            }
            className={`inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider ${tokens.textPrimary} hover:opacity-75`}
          >
            {t.rooms.viewAll}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Inline Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setFilter(opt.id);
                if (trackRef.current) trackRef.current.scrollLeft = 0;
              }}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                active
                  ? tokens.primaryBtn
                  : `${tokens.surfaceBorder} ${tokens.surfaceBg} ${tokens.textSecondary} hover:opacity-80`
              )}
            >
              {filterLabels[opt.id]}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div
          className={`rounded-2xl border p-10 text-center ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
        >
          <BedDouble className={`mx-auto h-7 w-7 ${tokens.textSecondary}`} />
          <p className={`mt-2 text-sm font-medium ${tokens.textPrimary}`}>
            No rooms in this category
          </p>
        </div>
      ) : (
        <div
          ref={trackRef}
          className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:gap-6 sm:px-0 sm:scroll-pl-0"
        >
          {filtered.map((rt, idx) => {
            const soldOut = rt.availableRooms < 1;
            const detailHref = buildRoomDetailHref(rt.slug, {
              checkIn,
              checkOut,
            });
            const checkoutHref = `/checkout?roomTypeId=${rt.id}&roomName=${encodeURIComponent(
              rt.name
            )}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${totalGuests}&total=${rt.totalAmountCents}&nights=${rt.nightsCount}`;

            return (
              <Reveal
                key={rt.id}
                delayMs={idx * 70}
                className="w-[82%] shrink-0 snap-start sm:w-[340px] lg:w-[calc((100%-3rem)/3)]"
              >
                <article
                  className={`group flex h-full flex-col justify-between overflow-hidden rounded-2xl border shadow-xs transition duration-300 hover:-translate-y-1 hover:shadow-md ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
                >
                  <div>
                    <Link
                      href={detailHref}
                      className="relative block aspect-[16/10] w-full overflow-hidden bg-stone-100"
                    >
                      {rt.images?.[0] ? (
                        <Image
                          src={rt.images[0]}
                          alt={rt.name}
                          fill
                          sizes="(max-width: 768px) 85vw, 360px"
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-stone-400">
                          <BedDouble className="h-7 w-7" />
                        </div>
                      )}
                    </Link>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={detailHref} className="hover:underline">
                          <h3 className={`font-serif text-xl font-semibold ${tokens.textPrimary}`}>
                            {rt.name}
                          </h3>
                        </Link>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                            soldOut ? tokens.chipBg : tokens.badgeAvailable
                          }`}
                        >
                          {soldOut ? t.rooms.soldOut : `${rt.availableRooms} ${t.rooms.leftSuffix}`}
                        </span>
                      </div>

                      <p className={`mt-2 line-clamp-2 text-xs leading-5 ${tokens.textSecondary}`}>
                        {rt.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {rt.amenities.slice(0, 4).map((amenity) => (
                          <span
                            key={amenity}
                            className={`rounded-md px-2 py-0.5 text-[11px] ${tokens.chipBg}`}
                          >
                            {amenity}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className={`border-t p-5 pt-4 ${tokens.surfaceBorder}`}>
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className={`font-mono text-base font-semibold ${tokens.textPrimary}`}>
                          {formatCurrencyIDR(rt.baseRateCents)}
                        </p>
                        <p className={`text-[11px] ${tokens.textSecondary}`}>
                          {t.rooms.perNight} · {t.rooms.max} {rt.maxGuests}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-mono text-xs font-medium ${tokens.textPrimary}`}>
                          {formatCurrencyIDR(rt.totalAmountCents)}
                        </p>
                        <p className={`text-[11px] ${tokens.textSecondary}`}>
                          {rt.nightsCount} {rt.nightsCount === 1 ? t.rooms.night : t.rooms.nights}
                        </p>
                      </div>
                    </div>

                    {soldOut ? (
                      <button
                        type="button"
                        disabled
                        className={`mt-4 w-full cursor-not-allowed rounded-lg px-4 py-2.5 text-xs font-medium opacity-50 ${tokens.chipBg}`}
                      >
                        {t.rooms.soldOut}
                      </button>
                    ) : (
                      <Link
                        href={checkoutHref}
                        className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${tokens.primaryBtn}`}
                      >
                        {t.rooms.bookNow}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
