'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BedDouble,
  Calendar,
  Car,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { BallroomInquiryModal } from '@/components/BallroomInquiryModal';
import { PublicHeader } from '@/components/PublicHeader';
import { SocialHighlightsSection } from '@/components/SocialHighlightsSection';
import { formatCurrencyIDR, getDefaultStayDates } from '@/lib/format';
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

export default function HomePage() {
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(2);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roomTypes, setRoomTypes] = useState<RoomTypeAvailability[]>([]);
  const [settings, setSettings] = useState<HotelSettingsDto | null>(null);

  const fetchAvailability = useCallback(
    async (inDate = checkIn, outDate = checkOut, guestCount = guests) => {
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
    [checkIn, checkOut, guests]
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
        const [availRes, settingsRes] = await Promise.all([
          fetch(`/api/availability?${qs.toString()}`),
          fetch('/api/settings'),
        ]);
        const availData = await availRes.json();
        const settingsData = settingsRes.ok ? await settingsRes.json() : null;
        if (cancelled) return;
        setCheckIn(defaults.checkIn);
        setCheckOut(defaults.checkOut);
        if (settingsData?.settings) {
          setSettings(settingsData.settings);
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
    void fetchAvailability();
  }

  const tokens = getThemeTokens(settings?.themePreset);

  return (
    <div className={`min-h-screen ${tokens.pageBg}`}>
      <PublicHeader
        hotelName={settings?.hotelName}
        themePreset={settings?.themePreset}
      />

      {/* Editorial Hero Section */}
      <section className={`border-b ${tokens.surfaceBorder} ${tokens.surfaceBg}`}>
        <div className="mx-auto max-w-6xl px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
                <MapPin className="h-3.5 w-3.5" />
                <span>Sidareja Center · Cilacap</span>
              </div>
              <h1
                className={`mt-4 text-3xl font-semibold tracking-tight sm:text-4xl ${tokens.textPrimary}`}
              >
                {settings?.tagline ??
                  'Comfort Stay & Event Ballroom in the Heart of Sidareja'}
              </h1>
              <p className={`mt-3 text-sm leading-6 ${tokens.textSecondary}`}>
                Direct room reservation with instant online payment or flexible pay-at-hotel settlement. Steps from Alun-Alun Sidareja with direct-access parking.
              </p>

              <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium text-teal-800">
                <span className="inline-flex items-center gap-1.5">
                  <Car className="h-4 w-4" />
                  Park-in-Front Access
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  Wedding & Event Ballroom
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  24h Front Desk
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/paradise/hero.jpg"
                  alt={settings?.hotelName ?? 'Hotel Paradise Sidareja'}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Availability Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className={`mt-8 grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-4 ${tokens.surfaceBorder} ${tokens.surfaceMutedBg}`}
          >
            <div>
              <label
                className={`flex items-center gap-1.5 text-xs font-medium ${tokens.textSecondary}`}
              >
                <Calendar className="h-3.5 w-3.5" />
                Check-in
              </label>
              <input
                type="date"
                required
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm focus:outline-none ${tokens.inputBorder} ${tokens.inputBg}`}
              />
            </div>

            <div>
              <label
                className={`flex items-center gap-1.5 text-xs font-medium ${tokens.textSecondary}`}
              >
                <Calendar className="h-3.5 w-3.5" />
                Check-out
              </label>
              <input
                type="date"
                required
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm focus:outline-none ${tokens.inputBorder} ${tokens.inputBg}`}
              />
            </div>

            <div>
              <label
                className={`flex items-center gap-1.5 text-xs font-medium ${tokens.textSecondary}`}
              >
                <Users className="h-3.5 w-3.5" />
                Guests
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none ${tokens.inputBorder} ${tokens.inputBg}`}
              >
                {[1, 2, 3, 4].map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:opacity-50 ${tokens.primaryBtn}`}
              >
                <Search className="h-4 w-4" />
                Check Availability
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Live Room Inventory Grid */}
      <main className="mx-auto max-w-6xl space-y-14 px-6 py-12">
        <section>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-widest ${tokens.textSecondary}`}>
                Accommodation
              </p>
              <h2 className={`mt-1 text-2xl font-semibold ${tokens.textPrimary}`}>
                Available Room Types
              </h2>
            </div>
          </div>

          {loading && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className={`h-80 animate-pulse rounded-xl border p-5 ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
                >
                  <div className="h-32 rounded-lg bg-stone-500/15" />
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
              className={`rounded-xl border p-10 text-center ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
            >
              <BedDouble className={`mx-auto h-8 w-8 ${tokens.textSecondary}`} />
              <h3 className={`mt-3 text-base font-semibold ${tokens.textPrimary}`}>
                No rooms match your criteria
              </h3>
              <p className={`mt-1 text-sm ${tokens.textSecondary}`}>
                Try adjusting your dates or guest count.
              </p>
            </div>
          )}

          {!loading && !error && roomTypes.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {roomTypes.map((rt) => {
                const soldOut = rt.availableRooms < 1;
                const checkoutHref = `/checkout?roomTypeId=${rt.id}&roomName=${encodeURIComponent(
                  rt.name
                )}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&total=${rt.totalAmountCents}&nights=${rt.nightsCount}`;

                return (
                  <article
                    key={rt.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-xl border shadow-xs ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
                  >
                    <div>
                      <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/paradise/room-suite.jpg"
                          alt={rt.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className={`text-base font-semibold ${tokens.textPrimary}`}>
                            {rt.name}
                          </h3>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-medium ${
                              soldOut ? tokens.chipBg : tokens.badgeAvailable
                            }`}
                          >
                            {soldOut ? 'Sold Out' : `${rt.availableRooms} left`}
                          </span>
                        </div>

                        <p className={`mt-2 text-xs leading-5 ${tokens.textSecondary}`}>
                          {rt.description}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {rt.amenities.map((amenity) => (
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
                            per night · max {rt.maxGuests}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`font-mono text-xs font-medium ${tokens.textPrimary}`}>
                            {formatCurrencyIDR(rt.totalAmountCents)}
                          </p>
                          <p className={`text-[11px] ${tokens.textSecondary}`}>
                            {rt.nightsCount} {rt.nightsCount === 1 ? 'night' : 'nights'}
                          </p>
                        </div>
                      </div>

                      {soldOut ? (
                        <button
                          type="button"
                          disabled
                          className={`mt-4 w-full cursor-not-allowed rounded-lg px-4 py-2 text-xs font-medium opacity-50 ${tokens.chipBg}`}
                        >
                          Unavailable
                        </button>
                      ) : (
                        <Link
                          href={checkoutHref}
                          className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium transition ${tokens.primaryBtn}`}
                        >
                          Select Room
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Ballroom & Facilities Showcase */}
        <section
          className={`grid grid-cols-1 items-center gap-8 rounded-2xl border p-6 lg:grid-cols-12 lg:p-8 ${tokens.surfaceBorder} ${tokens.surfaceBg}`}
        >
          <div className="aspect-[16/10] overflow-hidden rounded-xl bg-stone-100 lg:col-span-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/paradise/ballroom.jpg"
              alt="Aula Ballroom Hotel Paradise Sidareja"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-4 lg:col-span-6">
            <p className={`text-xs font-semibold uppercase tracking-widest ${tokens.textSecondary}`}>
              Events & Facilities
            </p>
            <h2 className={`text-2xl font-semibold ${tokens.textPrimary}`}>
              Aula & Ballroom for Weddings, Reunions & Corporate Gatherings
            </h2>
            <p className={`text-sm leading-6 ${tokens.textSecondary}`}>
              Host community celebrations, wedding receptions, or regional meetings in our spacious Sidareja ballroom—complete with wide courtyard parking and VIP guest suites.
            </p>
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div className={`rounded-lg border p-3.5 ${tokens.surfaceBorder} ${tokens.surfaceMutedBg}`}>
                <p className={`text-xs font-semibold ${tokens.textPrimary}`}>
                  Spacious Courtyard Parking
                </p>
                <p className={`mt-1 text-xs ${tokens.textSecondary}`}>
                  Direct park-in-front access for selected ground-floor rooms.
                </p>
              </div>
              <div className={`rounded-lg border p-3.5 ${tokens.surfaceBorder} ${tokens.surfaceMutedBg}`}>
                <p className={`text-xs font-semibold ${tokens.textPrimary}`}>
                  Central Sidareja Location
                </p>
                <p className={`mt-1 text-xs ${tokens.textSecondary}`}>
                  Minutes from Alun-Alun Sidareja, local market, and transit hubs.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <BallroomInquiryModal
                hotelName={settings?.hotelName ?? 'Hotel Paradise Sidareja'}
                phone={settings?.phone ?? '+62 813-9534-3349'}
                themePreset={settings?.themePreset}
              />
            </div>
          </div>
        </section>

        <SocialHighlightsSection themePreset={settings?.themePreset} />
      </main>

      {/* Location & Direct Contact Footer */}
      <footer className={`border-t ${tokens.surfaceBorder} ${tokens.surfaceBg}`}>
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-6 py-8 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <p className={`text-sm font-semibold ${tokens.textPrimary}`}>
              {settings?.hotelName ?? 'Hotel Paradise Sidareja'}
            </p>
            <p className={`flex items-center gap-1.5 text-xs ${tokens.textSecondary}`}>
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>
                {settings?.address ||
                  'Jl. Jenderal Ahmad Yani No. 63, Sidareja, Cilacap, Jawa Tengah 53261'}
              </span>
            </p>
            <p className={`flex items-center gap-1.5 font-mono text-xs ${tokens.textSecondary}`}>
              <Phone className="h-3.5 w-3.5 shrink-0" />
              <span>{settings?.phone || '+62 813-9534-3349'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
            <a
              href="https://www.instagram.com/paradise_sidareja/"
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 ${tokens.surfaceBorder} ${tokens.textPrimary} hover:opacity-80`}
            >
              @paradise_sidareja
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://wa.me/6281395343349"
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 ${tokens.primaryBtn}`}
            >
              WhatsApp Reception
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
