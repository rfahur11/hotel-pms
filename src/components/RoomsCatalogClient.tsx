'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BedDouble,
  Calendar,
  Images,
  RefreshCw,
  Search,
  Snowflake,
  Tv,
  Users,
  Utensils,
  Wifi,
} from 'lucide-react';
import { DateRangePicker } from '@/components/DateRangePicker';
import { GuestsRoomsPicker } from '@/components/GuestsRoomsPicker';
import { PublicHeader } from '@/components/PublicHeader';
import { RoomDetailsModal } from '@/components/RoomModals';
import type { RoomTypeAvailabilityItem } from '@/components/RoomsCarousel';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatCurrencyIDR, getDefaultStayDates } from '@/lib/format';
import { useLanguage } from '@/lib/i18n';
import { buildRoomDetailHref } from '@/lib/room-catalog';
import { cn } from '@/lib/utils';

type CategoryFilter = 'ALL' | 'STANDARD_DELUXE' | 'SUITES' | 'FAMILY';
type SortMode = 'RECOMMENDED' | 'PRICE_ASC' | 'CAPACITY_DESC';

interface RoomsCatalogClientProps {
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialAdults: number;
  initialChildren: number;
  initialRooms: number;
}

const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: 'ALL', label: 'All Rooms' },
  { id: 'STANDARD_DELUXE', label: 'Standard & Deluxe' },
  { id: 'SUITES', label: 'Suites' },
  { id: 'FAMILY', label: 'Family' },
];

export function RoomsCatalogClient({
  initialCheckIn,
  initialCheckOut,
  initialAdults,
  initialChildren,
  initialRooms,
}: RoomsCatalogClientProps) {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(initialCheckIn ?? '');
  const [checkOut, setCheckOut] = useState(initialCheckOut ?? '');
  const [adults, setAdults] = useState(initialAdults);
  const [childrenCount, setChildrenCount] = useState(initialChildren);
  const [roomsCount, setRoomsCount] = useState(initialRooms);

  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortMode>('RECOMMENDED');

  const { locale, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roomTypes, setRoomTypes] = useState<RoomTypeAvailabilityItem[]>([]);
  const [detailsRoom, setDetailsRoom] = useState<RoomTypeAvailabilityItem | null>(
    null
  );

  const guestsPerRoom = Math.max(
    1,
    Math.min(10, Math.ceil((adults + childrenCount) / roomsCount))
  );

  const loadAvailability = useCallback(
    async (inDate: string, outDate: string, perRoom: number) => {
      if (!inDate || !outDate) return;
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          checkIn: inDate,
          checkOut: outDate,
          guests: String(perRoom),
        });
        const res = await fetch(`/api/availability?${qs.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setRoomTypes(json.roomTypes ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load rooms.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let activeIn = initialCheckIn;
    let activeOut = initialCheckOut;
    if (!activeIn || !activeOut) {
      const defaults = getDefaultStayDates();
      activeIn = defaults.checkIn;
      activeOut = defaults.checkOut;
    }

    const raf = window.requestAnimationFrame(() => {
      setCheckIn(activeIn);
      setCheckOut(activeOut);
      void loadAvailability(activeIn, activeOut, guestsPerRoom);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [initialCheckIn, initialCheckOut, guestsPerRoom, loadAvailability]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!checkIn || !checkOut) return;
    const qs = new URLSearchParams({
      checkIn,
      checkOut,
      adults: String(adults),
      children: String(childrenCount),
      rooms: String(roomsCount),
    });
    router.replace(`/rooms?${qs.toString()}`);
    void loadAvailability(checkIn, checkOut, guestsPerRoom);
  }

  const visibleRooms = roomTypes
    .filter((rt) => {
      if (category === 'ALL') return true;
      if (category === 'STANDARD_DELUXE') {
        return (
          rt.slug.includes('standard') ||
          rt.slug.includes('superior') ||
          rt.slug.includes('deluxe')
        );
      }
      if (category === 'SUITES') return rt.slug.includes('suite');
      return rt.maxGuests >= 3;
    })
    .sort((a, b) => {
      if (sortBy === 'PRICE_ASC') return a.baseRateCents - b.baseRateCents;
      if (sortBy === 'CAPACITY_DESC') return b.maxGuests - a.maxGuests;
      return a.id - b.id;
    });

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C2420]">
      <PublicHeader />

      {/* Sticky Compact Booking Bar */}
      <section className="sticky top-[65px] z-30 border-b border-border bg-white/95 shadow-xs backdrop-blur-md">
        <form
          onSubmit={handleSearch}
          className="mx-auto grid max-w-7xl grid-cols-1 gap-3 px-6 py-3.5 sm:grid-cols-4"
        >
          <div className="min-w-0 sm:col-span-2">
            <label className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Calendar className="h-3 w-3" />
              Check-in & Check-out
            </label>
            <DateRangePicker
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={(nextIn, nextOut) => {
                setCheckIn(nextIn);
                setCheckOut(nextOut);
              }}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Users className="h-3 w-3" />
              Guests & Rooms
            </label>
            <GuestsRoomsPicker
              adults={adults}
              childrenCount={childrenCount}
              rooms={roomsCount}
              onChange={(next) => {
                setAdults(next.adults);
                setChildrenCount(next.children);
                setRoomsCount(next.rooms);
              }}
            />
          </div>

          <div className="flex items-end">
            <Button
              type="submit"
              disabled={loading || !checkIn || !checkOut}
              className="h-11 w-full gap-2 bg-[#133C2D] text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#0F2D25]"
            >
              <Search className="h-4 w-4" />
              Update Search
            </Button>
          </div>
        </form>
      </section>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
        {/* Heading + Filter & Sort Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold">
              {t.catalog.pageTitle}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Live room-type inventory with instant online payment or pay-at-hotel settlement.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                    category === cat.id
                      ? 'border-[#133C2D] bg-[#133C2D] text-white'
                      : 'border-border bg-white text-muted-foreground hover:text-foreground'
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <Select
              value={sortBy}
              onValueChange={(val) => {
                if (val) setSortBy(val as SortMode);
              }}
            >
              <SelectTrigger className="w-44 bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RECOMMENDED">{t.catalog.recommended}</SelectItem>
                <SelectItem value="PRICE_ASC">{t.catalog.priceLowHigh}</SelectItem>
                <SelectItem value="CAPACITY_DESC">{t.catalog.capacity}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Tri-State UI */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-52 animate-pulse rounded-2xl border border-border bg-white"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-xs text-destructive">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadAvailability(checkIn, checkOut, guestsPerRoom)}
              className="gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && visibleRooms.length === 0 && (
          <div className="rounded-2xl border border-border bg-white p-12 text-center">
            <BedDouble className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-2 font-serif text-xl font-semibold">
              No rooms match your filter
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Adjust your category filter or stay dates above.
            </p>
          </div>
        )}

        {!loading && !error && visibleRooms.length > 0 && (
          <div className="space-y-5">
            {visibleRooms.map((rt) => {
              const gallery = rt.images ?? [];
              const sizeSqm = rt.sizeSqm ?? 0;
              const bedType = rt.bedType ?? '-';
              const soldOut = rt.availableRooms < roomsCount;
              const grandTotal = rt.totalAmountCents * roomsCount;
              const detailHref = buildRoomDetailHref(rt.slug, {
                checkIn,
                checkOut,
                adults,
                children: childrenCount,
                rooms: roomsCount,
              });

              return (
                <article
                  key={rt.id}
                  className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-white shadow-xs transition hover:shadow-md lg:grid-cols-12"
                >
                  {/* Left: Photo + Quick Gallery Trigger */}
                  <button
                    type="button"
                    onClick={() => setDetailsRoom(rt)}
                    className="group relative aspect-[16/10] w-full overflow-hidden bg-stone-100 text-left lg:col-span-4 lg:aspect-auto lg:h-full"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={gallery[0]}
                      alt={rt.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-sm">
                      <Images className="h-3 w-3" />
                      1/{gallery.length} Photos
                    </span>
                  </button>

                  {/* Middle: Specs & Key Amenities */}
                  <div className="flex flex-col justify-between p-6 lg:col-span-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={detailHref} className="hover:underline">
                          <h2 className="font-serif text-2xl font-semibold">
                            {rt.name}
                          </h2>
                        </Link>
                        {rt.category && (
                          <Badge className="bg-[#E8F0EC] text-[var(--brand-accent)] hover:bg-[#E8F0EC]">
                            {rt.category}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-5 text-muted-foreground">
                        {rt.description}
                      </p>
                    </div>

                    <div className="mt-4 space-y-3 border-t border-border pt-4">
                      <div className="flex flex-wrap gap-4 font-mono text-xs text-foreground">
                        <span>{sizeSqm} m²</span>
                        <span>· {bedType}</span>
                        <span>· Max {rt.maxGuests} guests/room</span>
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Wifi className="h-3.5 w-3.5" />
                          Wi-Fi
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Snowflake className="h-3.5 w-3.5" />
                          {rt.slug.includes('fan') ? 'Fan' : 'AC'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Tv className="h-3.5 w-3.5" />
                          TV
                        </span>
                        {rt.amenities.includes('Breakfast') && (
                          <span className="inline-flex items-center gap-1 text-primary">
                            <Utensils className="h-3.5 w-3.5" />
                            Breakfast
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Rate, Total & CTAs */}
                  <div className="flex flex-col justify-between border-t border-border bg-[#F5EFE6]/50 p-6 lg:col-span-3 lg:border-t-0 lg:border-l">
                    <div>
                      <span
                        className={cn(
                          'inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium',
                          soldOut
                            ? 'bg-muted text-muted-foreground'
                            : 'bg-[#E8F0EC] text-[#133C2D]'
                        )}
                      >
                        {soldOut
                          ? 'Unavailable'
                          : `${rt.availableRooms} rooms available`}
                      </span>
                      <p className="mt-3 font-mono text-2xl font-semibold">
                        {formatCurrencyIDR(rt.baseRateCents)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        per room / night
                      </p>
                      <p className="mt-2 font-mono text-xs font-medium text-foreground">
                        {formatCurrencyIDR(grandTotal)} total for {rt.nightsCount}{' '}
                        {rt.nightsCount === 1 ? 'night' : 'nights'}
                        {roomsCount > 1 ? ` · ${roomsCount} rooms` : ''}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-col gap-2">
                      <Button
                        type="button"
                        disabled={soldOut}
                        onClick={() => {
                          window.dispatchEvent(new Event('paradise:nav-start'));
                          const qs = new URLSearchParams({
                            roomTypeId: String(rt.id),
                            roomName: rt.name,
                            checkIn,
                            checkOut,
                            guests: String(adults + childrenCount),
                            adults: String(adults),
                            children: String(childrenCount),
                            rooms: String(roomsCount),
                            nights: String(rt.nightsCount),
                            total: String(grandTotal),
                            rate: String(rt.baseRateCents),
                          });
                          router.push(`/checkout?${qs.toString()}`);
                        }}
                        className="w-full bg-[#133C2D] text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#0F2D25]"
                      >
                        {locale === 'id' ? 'Pesan Sekarang' : 'Book Now'}
                      </Button>
                      <Link
                        href={detailHref}
                        className={cn(
                          buttonVariants({ variant: 'outline' }),
                          'w-full bg-white text-xs'
                        )}
                      >
                        Room Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <RoomDetailsModal
        room={detailsRoom}
        onClose={() => setDetailsRoom(null)}
        onBookNow={(rt) => {
          setDetailsRoom(null);
          window.dispatchEvent(new Event('paradise:nav-start'));
          const qs = new URLSearchParams({
            roomTypeId: String(rt.id),
            roomName: rt.name,
            checkIn,
            checkOut,
            guests: String(adults + childrenCount),
            adults: String(adults),
            children: String(childrenCount),
            rooms: String(roomsCount),
            nights: String(rt.nightsCount),
            total: String(rt.totalAmountCents * roomsCount),
            rate: String(rt.baseRateCents),
          });
          router.push(`/checkout?${qs.toString()}`);
        }}
      />
    </div>
  );
}
