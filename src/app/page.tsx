'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  BedDouble,
  Calendar,
  Car,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { DateRangePicker } from '@/components/DateRangePicker';
import { GuestsRoomsPicker } from '@/components/GuestsRoomsPicker';

const BallroomInquiryModal = dynamic(
  () =>
    import('@/components/BallroomInquiryModal').then(
      (m) => m.BallroomInquiryModal
    ),
  { ssr: false }
);
import { PublicHeader } from '@/components/PublicHeader';
import { Reveal } from '@/components/Reveal';
import {
  RoomsCarousel,
  type RoomTypeAvailabilityItem,
} from '@/components/RoomsCarousel';
import { SocialHighlightsSection } from '@/components/SocialHighlightsSection';
import { GoogleReviewsSection } from '@/components/GoogleReviewsSection';
import { getDefaultStayDates } from '@/lib/format';
import { useLanguage } from '@/lib/i18n';
import { getThemeTokens } from '@/lib/themes';
import type { HotelSettingsDto } from '@/services/settings';

interface RoomTypeAvailability {
  id: number;
  slug: string;
  name: string;
  description: string;
  baseRateCents: number;
  maxGuests: number;
  amenities: string[];
  availableRooms: number;
  nightsCount: number;
  totalAmountCents: number;
}

interface FeaturedPackageItem {
  id: number;
  tag: string;
  tagId: string;
  title: string;
  titleId: string;
  description: string;
  descriptionId: string;
  highlight: string;
  highlightId: string;
  targetUrl: string;
  ctaLabel: string;
  ctaLabelId: string;
}

export default function HomePage() {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const packagesTrackRef = useRef<HTMLDivElement | null>(null);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);
  const [roomsCount, setRoomsCount] = useState(1);

  const guestsPerRoom = Math.max(
    1,
    Math.min(10, Math.ceil((adults + childrenCount) / roomsCount))
  );
  const totalGuests = adults + childrenCount;

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomTypes, setRoomTypes] = useState<RoomTypeAvailability[]>([]);
  const [featuredPackages, setFeaturedPackages] = useState<FeaturedPackageItem[]>([]);
  const [settings, setSettings] = useState<HotelSettingsDto | null>(null);

  const fetchAvailability = useCallback(
    async (inDate = checkIn, outDate = checkOut, guestCount = guestsPerRoom) => {
      if (!inDate || !outDate) return;
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({
          checkIn: inDate,
          checkOut: outDate,
          guests: String(guestCount),
        });
        const res = await fetch(`/api/availability?${qs.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message ?? `Failed with HTTP ${res.status}`);
        }
        setRoomTypes(data.roomTypes ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load availability.');
      } finally {
        setLoading(false);
      }
    },
    [checkIn, checkOut, guestsPerRoom]
  );

  useEffect(() => {
    let cancelled = false;
    const defaults = getDefaultStayDates();
    const qs = new URLSearchParams({
      checkIn: defaults.checkIn,
      checkOut: defaults.checkOut,
      guests: '2',
    });

    void (async () => {
      try {
        const [availRes, settingsRes, packagesRes] = await Promise.all([
          fetch(`/api/availability?${qs.toString()}`),
          fetch('/api/settings'),
          fetch('/api/packages', { cache: 'no-store' }),
        ]);
        const availData = await availRes.json();
        const settingsData = settingsRes.ok ? await settingsRes.json() : null;
        const packagesData = packagesRes.ok ? await packagesRes.json() : null;
        if (cancelled) return;
        setCheckIn(defaults.checkIn);
        setCheckOut(defaults.checkOut);
        if (settingsData?.settings) {
          setSettings(settingsData.settings);
        }
        if (packagesData?.packages) {
          setFeaturedPackages(packagesData.packages);
        }
        if (!availRes.ok) {
          throw new Error(availData?.message ?? `Failed with HTTP ${availRes.status}`);
        }
        setRoomTypes(availData.roomTypes ?? []);
      } catch (err) {
        if (!cancelled) {
          setCheckIn(defaults.checkIn);
          setCheckOut(defaults.checkOut);
          setError(err instanceof Error ? err.message : 'Failed to load availability.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (searching) return;
    setSearching(true);
    window.dispatchEvent(new Event('paradise:nav-start'));
    const qs = new URLSearchParams({
      checkIn,
      checkOut,
      adults: String(adults),
      children: String(childrenCount),
      rooms: String(roomsCount),
    });
    router.push(`/rooms?${qs.toString()}`);
  }

  const tokens = getThemeTokens(settings?.themePreset);
  const hotelName = settings?.hotelName ?? 'Hotel Paradise Sidareja';
  const hotelAddress =
    settings?.address ||
    'Jl. Jenderal Ahmad Yani No. 63, Sidareja, Cilacap, Jawa Tengah 53261';
  const hotelPhone = settings?.phone || '+62 813-9534-3349';

  return (
    <div className={`min-h-screen overflow-x-clip ${tokens.pageBg}`}>
      <PublicHeader
        hotelName={hotelName}
        themePreset={settings?.themePreset}
        transparentOverHero
      />

      {/* Full-Bleed Cinematic Hero */}
      <section
        id="book-now"
        className="relative flex min-h-[84vh] flex-col justify-end overflow-hidden bg-stone-900 pt-24"
      >
        <Image
          src={settings?.heroImageUrl || '/images/paradise/hero.jpg'}
          alt={hotelName}
          fill
          priority
          sizes="100vw"
          className="animate-ken-burns object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0E1E19]/70 via-[#0E1E19]/45 to-[#0E1E19]/85" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-10 pt-16">
          <div className="mx-auto max-w-3xl text-center text-white">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5" />
              {locale === 'id'
                ? settings?.heroBadgeId || t.hero.locationTag
                : settings?.heroBadgeEn || t.hero.locationTag}
            </p>
            <h1 className="mt-5 font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {locale === 'id'
                ? settings?.heroTitleId || t.hero.tagline
                : settings?.heroTitleEn || settings?.tagline || t.hero.tagline}
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-white/85">
              {locale === 'id'
                ? settings?.heroSubtitleId || t.hero.subtitle
                : settings?.heroSubtitleEn || t.hero.subtitle}
            </p>
          </div>

          {/* Floating Booking Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className={`mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-3 rounded-2xl border p-4 shadow-2xl sm:grid-cols-4 ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
          >
            <div className="min-w-0 sm:col-span-2">
              <label
                className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${tokens.textSecondary}`}
              >
                <Calendar className="h-3.5 w-3.5" />
                {t.hero.checkInOut}
              </label>
              <div className="mt-1.5">
                <DateRangePicker
                  checkIn={checkIn}
                  checkOut={checkOut}
                  onChange={(nextIn, nextOut) => {
                    setCheckIn(nextIn);
                    setCheckOut(nextOut);
                  }}
                />
              </div>
            </div>

            <div className="min-w-0">
              <label
                className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${tokens.textSecondary}`}
              >
                <Users className="h-3.5 w-3.5" />
                {t.hero.guestsRooms}
              </label>
              <div className="mt-1.5">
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

            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading || searching}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-xs font-semibold uppercase tracking-wider transition disabled:opacity-70 ${tokens.primaryBtn}`}
              >
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                {searching
                  ? locale === 'id'
                    ? 'Memeriksa ketersediaan...'
                    : 'Checking availability...'
                  : t.hero.checkAvailability}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Editorial Brand Manifesto */}
      <section className={`border-b ${tokens.surfaceBorder} ${tokens.surfaceBg}`}>
        <Reveal className="mx-auto max-w-6xl px-6 py-16 text-center">
          <p className={`text-xs font-semibold uppercase tracking-[0.22em] ${tokens.textSecondary}`}>
            {t.hero.philosophyLabel}
          </p>
          <h2 className={`mx-auto mt-3 max-w-2xl font-serif text-3xl font-semibold sm:text-4xl ${tokens.textPrimary}`}>
            {t.hero.philosophyTitle}
          </h2>
          <p className={`mx-auto mt-4 max-w-2xl text-sm leading-7 ${tokens.textSecondary}`}>
            {t.hero.philosophyBody}
          </p>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className={`rounded-xl border p-4 ${tokens.surfaceBorder} ${tokens.surfaceMutedBg}`}>
              <Car className={`mx-auto h-5 w-5 ${tokens.textPrimary}`} />
              <p className={`mt-2 text-xs font-semibold ${tokens.textPrimary}`}>
                {t.hero.highlights[2].title}
              </p>
              <p className={`mt-1 text-[11px] ${tokens.textSecondary}`}>
                {t.hero.highlights[2].sub}
              </p>
            </div>
            <div className={`rounded-xl border p-4 ${tokens.surfaceBorder} ${tokens.surfaceMutedBg}`}>
              <Sparkles className={`mx-auto h-5 w-5 ${tokens.textPrimary}`} />
              <p className={`mt-2 text-xs font-semibold ${tokens.textPrimary}`}>
                {t.hero.highlights[1].title}
              </p>
              <p className={`mt-1 text-[11px] ${tokens.textSecondary}`}>
                {t.hero.highlights[1].sub}
              </p>
            </div>
            <div className={`rounded-xl border p-4 ${tokens.surfaceBorder} ${tokens.surfaceMutedBg}`}>
              <Clock className={`mx-auto h-5 w-5 ${tokens.textPrimary}`} />
              <p className={`mt-2 text-xs font-semibold ${tokens.textPrimary}`}>
                {t.hero.highlights[0].title}
              </p>
              <p className={`mt-1 text-[11px] ${tokens.textSecondary}`}>
                {t.hero.highlights[0].sub}
              </p>
            </div>
            <div className={`rounded-xl border p-4 ${tokens.surfaceBorder} ${tokens.surfaceMutedBg}`}>
              <Compass className={`mx-auto h-5 w-5 ${tokens.textPrimary}`} />
              <p className={`mt-2 text-xs font-semibold ${tokens.textPrimary}`}>
                {t.hero.highlights[3].title}
              </p>
              <p className={`mt-1 text-[11px] ${tokens.textSecondary}`}>
                {t.hero.highlights[3].sub}
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      <main className="mx-auto max-w-7xl space-y-20 px-6 py-16">
        {/* Accommodations Carousel */}
        <section id="rooms">
          {loading && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`h-96 animate-pulse rounded-2xl border p-5 ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
                >
                  <div className="h-40 rounded-xl bg-stone-500/15" />
                  <div className="mt-4 h-5 w-1/2 rounded bg-stone-500/20" />
                  <div className="mt-2 h-4 w-full rounded bg-stone-500/10" />
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
                <div>
                  <h3 className="text-sm font-semibold">
                    Unable to load live room availability
                  </h3>
                  <p className="mt-1 text-xs text-red-700">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void fetchAvailability()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-medium text-red-800 hover:bg-red-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {!loading && !error && roomTypes.length === 0 && (
            <div
              className={`rounded-2xl border p-12 text-center ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
            >
              <BedDouble className={`mx-auto h-8 w-8 ${tokens.textSecondary}`} />
              <h3 className={`mt-3 font-serif text-xl font-semibold ${tokens.textPrimary}`}>
                No rooms match your criteria
              </h3>
              <p className={`mt-1 text-sm ${tokens.textSecondary}`}>
                Try adjusting your dates or guest count.
              </p>
            </div>
          )}

          {!loading && !error && roomTypes.length > 0 && (
            <RoomsCarousel
              roomTypes={roomTypes as RoomTypeAvailabilityItem[]}
              checkIn={checkIn}
              checkOut={checkOut}
              totalGuests={totalGuests}
              themePreset={settings?.themePreset}
            />
          )}
        </section>

        {/* Signature Experience: Split-Screen Ballroom */}
        <section
          id="experiences"
          className={`grid grid-cols-1 items-center gap-10 overflow-hidden rounded-2xl border p-6 lg:grid-cols-12 lg:p-10 ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
        >
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-stone-100 lg:col-span-6">
            <Image
              src="/images/paradise/ballroom.jpg"
              alt="Aula Ballroom Hotel Paradise Sidareja"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div className="space-y-4 lg:col-span-6">
            <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${tokens.textSecondary}`}>
              {t.homeSections.ballroomEyebrow}
            </p>
            <h2 className={`font-serif text-3xl font-semibold ${tokens.textPrimary}`}>
              {t.homeSections.ballroomTitle}
            </h2>
            <p className={`text-sm leading-7 ${tokens.textSecondary}`}>
              {t.homeSections.ballroomDesc}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/ballroom"
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition ${tokens.primaryBtn}`}
              >
                {t.homeSections.exploreBallroom}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <BallroomInquiryModal
                hotelName={hotelName}
                phone={hotelPhone}
                themePreset={settings?.themePreset}
              />
            </div>
          </div>
        </section>

        {/* Curated Stay & Event Packages */}
        <section id="packages" className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${tokens.textSecondary}`}>
                {t.homeSections.packagesEyebrow}
              </p>
              <h2 className={`mt-1 font-serif text-3xl font-semibold ${tokens.textPrimary}`}>
                {t.homeSections.packagesTitle}
              </h2>
            </div>

            {featuredPackages.length > 3 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous packages"
                  onClick={() => {
                    const el = packagesTrackRef.current;
                    if (!el) return;
                    el.scrollBy({
                      left: -Math.max(300, Math.round(el.clientWidth * 0.7)),
                      behavior: 'smooth',
                    });
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition hover:opacity-80 ${tokens.surfaceBorder} ${tokens.surfaceBg} ${tokens.textPrimary}`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next packages"
                  onClick={() => {
                    const el = packagesTrackRef.current;
                    if (!el) return;
                    el.scrollBy({
                      left: Math.max(300, Math.round(el.clientWidth * 0.7)),
                      behavior: 'smooth',
                    });
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition hover:opacity-80 ${tokens.surfaceBorder} ${tokens.surfaceBg} ${tokens.textPrimary}`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div
            ref={packagesTrackRef}
            className={
              featuredPackages.length > 3
                ? '-mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-2 scroll-pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:scroll-pl-0'
                : 'grid grid-cols-1 gap-6 md:grid-cols-3'
            }
          >
            {featuredPackages.map((pkg) => {
              const tagText = locale === 'id' && pkg.tagId ? pkg.tagId : pkg.tag;
              const titleText = locale === 'id' && pkg.titleId ? pkg.titleId : pkg.title;
              const descText =
                locale === 'id' && pkg.descriptionId
                  ? pkg.descriptionId
                  : pkg.description;
              const highlightText =
                locale === 'id' && pkg.highlightId ? pkg.highlightId : pkg.highlight;
              const ctaText =
                locale === 'id' && pkg.ctaLabelId ? pkg.ctaLabelId : pkg.ctaLabel;

              return (
                <div
                  key={pkg.id}
                  className={`flex flex-col justify-between rounded-2xl border p-6 ${tokens.surfaceBorder} ${tokens.surfaceBg} ${
                    featuredPackages.length > 3
                      ? 'w-[85%] shrink-0 snap-start md:w-[calc((100%-3rem)/3)]'
                      : ''
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tokens.badgeAvailable}`}
                    >
                      {tagText}
                    </span>
                    <h3 className={`mt-3 font-serif text-xl font-semibold ${tokens.textPrimary}`}>
                      {titleText}
                    </h3>
                    <p className={`mt-2 text-xs leading-6 ${tokens.textSecondary}`}>
                      {descText}
                    </p>
                  </div>
                  <div className={`mt-5 flex items-center justify-between border-t pt-4 ${tokens.surfaceBorder}`}>
                    <span className={`font-mono text-xs font-medium ${tokens.textPrimary}`}>
                      {highlightText}
                    </span>
                    <Link
                      href={pkg.targetUrl || '/rooms'}
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${tokens.textPrimary} hover:opacity-75`}
                    >
                      {ctaText}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Verified Google & Curated Guest Reviews */}
        <GoogleReviewsSection themePreset={settings?.themePreset} />

        {/* Social Media Reels & Video Tour */}
        <SocialHighlightsSection themePreset={settings?.themePreset} />

        {/* Destination & Location Guide */}
        <section
          id="location"
          className={`grid grid-cols-1 items-center gap-8 rounded-2xl border p-6 lg:grid-cols-12 lg:p-10 ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
        >
          <div className="space-y-4 lg:col-span-6">
            <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${tokens.textSecondary}`}>
              {t.homeSections.locationEyebrow}
            </p>
            <h2 className={`font-serif text-3xl font-semibold ${tokens.textPrimary}`}>
              {t.homeSections.locationTitle}
            </h2>
            <p className={`text-sm leading-7 ${tokens.textSecondary}`}>
              {hotelAddress} — {t.homeSections.locationSub}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="https://www.google.com/maps/search/?api=1&query=Hotel+Paradise+Sidareja+Cilacap"
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold uppercase tracking-wider ${tokens.primaryBtn}`}
              >
                {t.homeSections.openMaps}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://wa.me/6281395343349"
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider ${tokens.surfaceBorder} ${tokens.textPrimary}`}
              >
                {t.homeSections.callWhatsApp}
                <Phone className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className={`aspect-[16/10] overflow-hidden rounded-xl border lg:col-span-6 ${tokens.surfaceBorder} ${tokens.surfaceMutedBg}`}>
            <iframe
              title="Hotel Paradise Sidareja Location Map"
              loading="lazy"
              src="https://www.openstreetmap.org/export/embed.html?bbox=108.775%2C-7.495%2C108.810%2C-7.470&layer=mapnik"
              className="h-full w-full border-0"
            />
          </div>
        </section>
      </main>

      {/* Multi-Column Luxury Footer */}
      <footer className={`border-t ${tokens.surfaceBorder} ${tokens.surfaceBg}`}>
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-6 py-12 sm:grid-cols-3">
          <div className="space-y-2">
            <p className={`font-serif text-lg font-semibold ${tokens.textPrimary}`}>
              {hotelName}
            </p>
            <p className={`text-xs leading-6 ${tokens.textSecondary}`}>
              {hotelAddress}
            </p>
            <p className={`font-mono text-xs ${tokens.textSecondary}`}>
              {hotelPhone}
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className={`font-semibold uppercase tracking-wider ${tokens.textPrimary}`}>
              Guest & Staff Links
            </p>
            <ul className={`space-y-1.5 ${tokens.textSecondary}`}>
              <li>
                <Link href="/#rooms" className="hover:opacity-75">
                  Rooms & Availability
                </Link>
              </li>
              <li>
                <Link href="/booking/lookup" className="hover:opacity-75">
                  Check My Reservation
                </Link>
              </li>
              <li>
                <Link href="/pms/login" className="hover:opacity-75">
                  Staff PMS Portal
                </Link>
              </li>
              <li>
                <Link href="/api-docs" className="hover:opacity-75">
                  OpenAPI 3.1 Console
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-xs">
            <p className={`font-semibold uppercase tracking-wider ${tokens.textPrimary}`}>
              Connect
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="https://www.instagram.com/paradise_sidareja/"
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 font-medium ${tokens.surfaceBorder} ${tokens.textPrimary} hover:opacity-80`}
              >
                @paradise_sidareja
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://wa.me/6281395343349"
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-medium ${tokens.primaryBtn}`}
              >
                WhatsApp
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
