'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import {
  ArrowRight,
  BedDouble,
  Car,
  ChevronRight,
  Clock,
  Coffee,
  Images,
  Maximize2,
  Snowflake,
  Tv,
  Users,
  Wifi,
} from 'lucide-react';
import { DateRangePicker } from '@/components/DateRangePicker';
import { GuestsRoomsPicker } from '@/components/GuestsRoomsPicker';
import { PublicHeader } from '@/components/PublicHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  RoomReviewsSection,
  type RoomReviewRow,
} from '@/components/RoomReviewsSection';
import { formatCurrencyIDR, getDefaultStayDates } from '@/lib/format';
import { useLanguage } from '@/lib/i18n';
import { buildRoomDetailHref } from '@/lib/room-catalog';

export interface RoomDetailDto {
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
}

interface RoomDetailClientProps {
  room: RoomDetailDto;
  otherRooms: RoomDetailDto[];
  reviews: RoomReviewRow[];
  googleReviewUrl?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialAdults: number;
  initialChildren: number;
  initialRooms: number;
}

function getAmenityIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes('wi-fi')) return <Wifi className="h-4 w-4 text-primary" />;
  if (lower.includes('ac')) return <Snowflake className="h-4 w-4 text-primary" />;
  if (lower.includes('tv')) return <Tv className="h-4 w-4 text-primary" />;
  if (lower.includes('breakfast')) return <Coffee className="h-4 w-4 text-primary" />;
  if (lower.includes('parking')) return <Car className="h-4 w-4 text-primary" />;
  return <BedDouble className="h-4 w-4 text-primary" />;
}

export function RoomDetailClient({
  room,
  otherRooms,
  reviews,
  googleReviewUrl,
  initialCheckIn,
  initialCheckOut,
  initialAdults,
  initialChildren,
  initialRooms,
}: RoomDetailClientProps) {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(initialCheckIn ?? '');
  const [checkOut, setCheckOut] = useState(initialCheckOut ?? '');
  const [adults, setAdults] = useState(initialAdults);
  const [childrenCount, setChildrenCount] = useState(initialChildren);
  const [roomsCount, setRoomsCount] = useState(initialRooms);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const { locale, t } = useLanguage();

  useEffect(() => {
    if (initialCheckIn && initialCheckOut) return;
    const defaults = getDefaultStayDates();
    const raf = window.requestAnimationFrame(() => {
      setCheckIn(defaults.checkIn);
      setCheckOut(defaults.checkOut);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [initialCheckIn, initialCheckOut]);

  const gallery = room.images ?? [];
  const sizeSqm = room.sizeSqm ?? 0;
  const bedType = room.bedType ?? '-';
  const nightsCount =
    checkIn && checkOut
      ? Math.max(1, differenceInCalendarDays(parseISO(checkOut), parseISO(checkIn)))
      : 1;
  const subtotalPerRoom = room.baseRateCents * nightsCount;
  const grandTotal = subtotalPerRoom * roomsCount;

  function handleReserve() {
    if (!checkIn || !checkOut) return;
    window.dispatchEvent(new Event('paradise:nav-start'));
    const qs = new URLSearchParams({
      roomTypeId: String(room.id),
      roomName: room.name,
      checkIn,
      checkOut,
      guests: String(adults + childrenCount),
      adults: String(adults),
      children: String(childrenCount),
      rooms: String(roomsCount),
      nights: String(nightsCount),
      total: String(grandTotal),
      rate: String(room.baseRateCents),
    });
    router.push(`/checkout?${qs.toString()}`);
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C2420]">
      <PublicHeader />

      <main className="mx-auto max-w-7xl space-y-10 px-6 py-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/rooms" className="hover:text-foreground">
            Rooms
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-foreground">{room.name}</span>
        </nav>

        {/* 5-Photo Bento Gallery (Desktop) / Swipeable Carousel (Mobile) */}
        <section className="relative">
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {gallery.map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="aspect-[16/10] w-[85%] shrink-0 snap-start overflow-hidden rounded-2xl border border-border"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${room.name} photo ${i + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>

          <div className="hidden h-[420px] grid-cols-4 grid-rows-2 gap-3 overflow-hidden rounded-2xl md:grid">
            {gallery.map((src, i) => (
              <button
                key={`${src}-${i}`}
                type="button"
                onClick={() => setGalleryOpen(true)}
                className={`group relative overflow-hidden bg-stone-100 ${
                  i === 0 ? 'col-span-2 row-span-2' : ''
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${room.name} view ${i + 1}`}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setGalleryOpen(true)}
            className="absolute right-4 bottom-4 gap-1.5 bg-white/95 text-xs shadow-sm backdrop-blur-sm"
          >
            <Images className="h-3.5 w-3.5" />
            View All Photos
          </Button>
        </section>

        {/* Two-Column Detail + Sticky Reservation Widget */}
        <section className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
                  {room.name}
                </h1>
                {room.category && (
                  <Badge className="bg-[#E8F0EC] text-[var(--brand-accent)]">
                    {room.category}
                  </Badge>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-4 border-y border-border py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Maximize2 className="h-3.5 w-3.5 text-primary" />
                  {sizeSqm} m²
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BedDouble className="h-3.5 w-3.5 text-primary" />
                  {bedType}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  Max {room.maxGuests} Guests
                </span>
              </div>

              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                {room.description}
              </p>
            </div>

            {/* Room Amenities Grid */}
            <div>
              <h2 className="font-serif text-2xl font-semibold">Room Amenities</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {room.amenities.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-white p-3 text-xs font-medium"
                  >
                    {getAmenityIcon(item)}
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* House Rules & Policies */}
            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
                  <Clock className="h-4 w-4 text-primary" />
                  {t.detail.houseRulesTitle}
                </h2>
                <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold">Check-in / Check-out</dt>
                    <dd className="mt-0.5 text-muted-foreground">
                      Check-in from 14:00 WIB · Check-out until 12:00 WIB
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Extra Bed</dt>
                    <dd className="mt-0.5 text-muted-foreground">{t.detail.extraBed}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="font-semibold">Reschedule & Cancellation</dt>
                    <dd className="mt-0.5 text-muted-foreground">
                      Pay-at-Hotel bookings are held until 18:00 WIB on arrival day. Free date reschedule up to 24 hours before check-in.
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Sticky Booking Widget */}
          <aside className="lg:col-span-5">
            <Card className="sticky top-24 border-border shadow-md">
              <CardContent className="space-y-5 p-6">
                <div>
                  <p className="font-mono text-2xl font-semibold">
                    {formatCurrencyIDR(room.baseRateCents)}
                    <span className="font-sans text-xs font-normal text-muted-foreground">
                      {' '}
                      / {t.rooms.night}
                    </span>
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Stay Dates
                    </p>
                    <DateRangePicker
                      checkIn={checkIn}
                      checkOut={checkOut}
                      onChange={(nextIn, nextOut) => {
                        setCheckIn(nextIn);
                        setCheckOut(nextOut);
                      }}
                    />
                  </div>

                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Guests & Rooms
                    </p>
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
                </div>

                <div className="space-y-2 border-t border-border pt-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {formatCurrencyIDR(room.baseRateCents)} × {nightsCount}{' '}
                      {nightsCount === 1 ? 'night' : 'nights'} × {roomsCount}{' '}
                      {roomsCount === 1 ? 'room' : 'rooms'}
                    </span>
                    <span className="font-mono font-medium">
                      {formatCurrencyIDR(grandTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 text-sm font-semibold">
                    <span>Total Estimate</span>
                    <span className="font-mono">{formatCurrencyIDR(grandTotal)}</span>
                  </div>
                </div>

                <Button
                  type="button"
                  size="lg"
                  disabled={!checkIn || !checkOut}
                  onClick={handleReserve}
                  className="w-full bg-[#133C2D] text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#0F2D25]"
                >
                  {locale === 'id' ? 'Pesan Sekarang' : 'Reserve Now'}
                </Button>
              </CardContent>
            </Card>
          </aside>
        </section>

        {/* Guest Reviews */}
        <RoomReviewsSection
          roomName={room.name}
          reviews={reviews}
          googleReviewUrl={googleReviewUrl}
        />

        {/* Cross-Sell: Explore Other Rooms */}
        {otherRooms.length > 0 && (
          <section className="space-y-6 border-t border-border pt-10">
            <h2 className="font-serif text-2xl font-semibold">
              Explore Other Rooms
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {otherRooms.slice(0, 3).map((other) => {
                const href = buildRoomDetailHref(other.slug, {
                  checkIn,
                  checkOut,
                  adults,
                  children: childrenCount,
                  rooms: roomsCount,
                });
                return (
                  <Link
                    key={other.id}
                    href={href}
                    className="group overflow-hidden rounded-2xl border border-border bg-white shadow-xs transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-stone-100">
                      {other.images?.[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={other.images[0]}
                          alt={other.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-serif text-lg font-semibold">
                          {other.name}
                        </h3>
                        <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5" />
                      </div>
                      <p className="mt-1 font-mono text-xs font-medium text-primary">
                        {formatCurrencyIDR(other.baseRateCents)} / night
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Full Gallery Lightbox */}
      <Dialog open={galleryOpen} onOpenChange={setGalleryOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">
              {room.name} — Photo Gallery
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {gallery.map((src, i) => (
              <div
                key={`${src}-lb-${i}`}
                className="aspect-[16/10] overflow-hidden rounded-xl border border-border"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${room.name} gallery ${i + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
