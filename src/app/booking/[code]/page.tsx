'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  MapPin,
  MessageCircle,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';
import { Button } from '@/components/ui/button';
import { formatCurrencyIDR } from '@/lib/format';
import {
  buildRoomBookingWhatsAppMessage,
  formatBookingStatus,
  formatPaymentMethod,
  formatPaymentStatus,
  saveRecentBooking,
  useLanguage,
} from '@/lib/i18n';

interface BookingDetailResponse {
  booking: {
    bookingCode: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    checkInDate: string;
    checkOutDate: string;
    nightsCount: number;
    guestsCount: number;
    totalAmountCents: number;
    guestName: string;
    expiresAt: string | null;
    arrivalCutoffAt: string | null;
    roomType: { name: string } | null;
    assignedRoom: { roomNumber: string; floor: number } | null;
  };
  folio: {
    roomTotalCents: number;
    extrasTotalCents: number;
    paidTotalCents: number;
    balanceCents: number;
    items: Array<{ id: number; description: string; amountCents: number }>;
  } | null;
}

function BookingDetailContent() {
  const params = useParams<{ code: string }>();
  const sp = useSearchParams();
  const code = params.code;
  const contact = sp.get('contact') ?? '';
  const { locale, t } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<BookingDetailResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [checkInTime, setCheckInTime] = useState('14:00');
  const [checkOutTime, setCheckOutTime] = useState('12:00');
  const [cutoffHour, setCutoffHour] = useState(18);

  const loadBooking = useCallback(async () => {
    if (!contact) {
      setError(t.bookingDetail.contactRequired);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/bookings/${encodeURIComponent(code)}?contact=${encodeURIComponent(contact)}`,
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message ?? `HTTP ${res.status}`);
      }
      setData(json);
      saveRecentBooking({ code: json.booking.bookingCode, contact });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch booking.');
    } finally {
      setLoading(false);
    }
  }, [code, contact, t.bookingDetail.contactRequired]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!contact) {
        if (!cancelled) {
          setError(t.bookingDetail.contactRequired);
          setLoading(false);
        }
        return;
      }
      try {
        const [res, settingsRes] = await Promise.all([
          fetch(`/api/bookings/${encodeURIComponent(code)}?contact=${encodeURIComponent(contact)}`),
          fetch('/api/settings'),
        ]);
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          throw new Error(json?.message ?? `HTTP ${res.status}`);
        }
        setData(json);
        saveRecentBooking({ code: json.booking.bookingCode, contact });
        if (settingsRes.ok) {
          const sJson = await settingsRes.json();
          if (sJson?.settings) {
            if (sJson.settings.checkInTime) setCheckInTime(sJson.settings.checkInTime);
            if (sJson.settings.checkOutTime) setCheckOutTime(sJson.settings.checkOutTime);
            if (typeof sJson.settings.arrivalCutoffHour === 'number') {
              setCutoffHour(sJson.settings.arrivalCutoffHour);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to fetch booking.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, contact, t.bookingDetail.contactRequired]);

  async function handleCopyCode(bookingCode: string) {
    try {
      await navigator.clipboard.writeText(bookingCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-rose-700" />
          <div>
            <h1 className="text-sm font-semibold text-rose-900">
              {t.bookingDetail.lookupFailed}
            </h1>
            <p className="mt-1 text-xs text-rose-800">{error}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void loadBooking()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.bookingDetail.retry}
              </button>
              <Link
                href="/booking/lookup"
                className="rounded-lg bg-[#133C2D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F3024]"
              >
                {t.bookingDetail.tryAnother}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { booking, folio } = data;
  const isPending = booking.status === 'PENDING_PAYMENT';
  const roomName = booking.roomType?.name ?? 'Room';
  const totalBalance = folio ? folio.balanceCents : booking.totalAmountCents;

  const waMessage = buildRoomBookingWhatsAppMessage({
    locale,
    hotelName: 'Hotel Paradise Sidareja',
    bookingCode: booking.bookingCode,
    roomName,
    checkIn: booking.checkInDate,
    checkOut: booking.checkOutDate,
    nights: booking.nightsCount,
    guests: booking.guestsCount,
    guestName: booking.guestName,
    totalFormatted: formatCurrencyIDR(totalBalance),
  });
  const waHref = `https://wa.me/6281395343349?text=${encodeURIComponent(waMessage)}`;

  return (
    <div className="space-y-6">
      {/* Main Reservation Summary Card */}
      <div className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-2xs print:border-stone-300 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              {isPending ? (
                <Clock className="h-5 w-5 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              )}
              <span className="font-mono text-lg font-semibold text-[#133C2D]">
                {booking.bookingCode}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCode(booking.bookingCode)}
                className="inline-flex items-center gap-1 rounded-full border border-[#D6CFC0] bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-medium text-[#133C2D] transition hover:bg-[#E8F1EC] print:hidden"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-700" />
                    {t.bookingDetail.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    {t.bookingDetail.copyCode}
                  </>
                )}
              </button>
            </div>
            <p className="mt-1.5 text-sm text-[#5C6660]">
              {t.bookingDetail.guestLabel}:{' '}
              <span className="font-medium text-[#133C2D]">{booking.guestName}</span> ·{' '}
              {roomName}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              {formatBookingStatus(booking.status, locale)}
            </span>
            <span className="rounded-full bg-[#133C2D] px-3 py-1 text-xs font-semibold text-white">
              {formatPaymentStatus(booking.paymentStatus, locale)}
            </span>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E6E1D6] pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[#5C6660]">{t.bookingDetail.checkIn}</dt>
            <dd className="mt-1 font-mono font-medium text-[#133C2D]">
              {booking.checkInDate}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5C6660]">{t.bookingDetail.checkOut}</dt>
            <dd className="mt-1 font-mono font-medium text-[#133C2D]">
              {booking.checkOutDate}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5C6660]">
              {t.bookingDetail.paymentMethod}
            </dt>
            <dd className="mt-1 font-medium text-[#133C2D]">
              {formatPaymentMethod(booking.paymentMethod, locale)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#5C6660]">{t.bookingDetail.assignedRoom}</dt>
            <dd className="mt-1 font-medium text-[#133C2D]">
              {booking.assignedRoom ? (
                <span className="font-mono">#{booking.assignedRoom.roomNumber}</span>
              ) : (
                t.bookingDetail.atCheckIn
              )}
            </dd>
          </div>
        </dl>
      </div>

      {/* Guest Folio Card */}
      {folio && (
        <div className="rounded-2xl border border-[#E6E1D6] bg-white p-6 shadow-2xs print:border-stone-300 print:shadow-none">
          <h2 className="font-serif text-xl font-semibold text-[#133C2D]">
            {t.bookingDetail.folioTitle}
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#5C6660]">
                {t.bookingDetail.roomCharges} ({booking.nightsCount}{' '}
                {booking.nightsCount === 1 ? t.rooms.night : t.rooms.nights})
              </dt>
              <dd className="font-mono text-[#133C2D]">
                {formatCurrencyIDR(folio.roomTotalCents)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#5C6660]">{t.bookingDetail.extras}</dt>
              <dd className="font-mono text-[#133C2D]">
                {formatCurrencyIDR(folio.extrasTotalCents)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#5C6660]">{t.bookingDetail.paid}</dt>
              <dd className="font-mono text-emerald-700">
                -{formatCurrencyIDR(folio.paidTotalCents)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[#E6E1D6] pt-3 font-semibold text-[#133C2D]">
              <dt>{t.bookingDetail.remainingBalance}</dt>
              <dd className="font-mono text-base">
                {formatCurrencyIDR(folio.balanceCents)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* Actionable Next-Step Bar */}
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#133C2D] px-5 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0F3024] sm:flex-none"
        >
          <MessageCircle className="h-4 w-4" />
          {t.bookingDetail.confirmWhatsApp}
        </a>

        <Button
          type="button"
          variant="outline"
          onClick={() => window.print()}
          className="gap-2 rounded-xl border-[#D6CFC0] bg-white px-4 py-2.5 text-xs font-semibold text-[#133C2D] hover:bg-[#FAF8F4]"
        >
          <Printer className="h-4 w-4" />
          {t.bookingDetail.printVoucher}
        </Button>

        <a
          href="https://www.google.com/maps/search/?api=1&query=Hotel+Paradise+Sidareja+Cilacap"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-[#D6CFC0] bg-white px-4 py-2.5 text-xs font-semibold text-[#133C2D] transition hover:bg-[#FAF8F4]"
        >
          <MapPin className="h-4 w-4 text-emerald-700" />
          {t.bookingDetail.directions}
        </a>
      </div>

      {/* Arrival & Payment Notice Card */}
      <div className="rounded-2xl border border-[#E6E1D6] bg-[#FAF8F4] p-5 text-xs text-[#3E4741]">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#133C2D]" />
          <div className="space-y-1.5">
            <p className="font-semibold text-[#133C2D]">
              {t.bookingDetail.noticeTitle}
            </p>
            <p>
              {locale === 'id'
                ? `Check-in standar mulai pukul ${checkInTime} WIB · Check-out maksimal pukul ${checkOutTime} WIB.`
                : `Standard check-in starts at ${checkInTime} WIB · Check-out by ${checkOutTime} WIB.`}
            </p>
            {booking.paymentMethod === 'PAY_AT_HOTEL' && (
              <p>
                {locale === 'id'
                  ? `Untuk pemesanan Bayar di Hotel, kamar ditahan hingga pukul ${cutoffHour}:00 WIB pada hari kedatangan. Hubungi resepsionis jika tiba lebih malam.`
                  : `For Pay at Hotel bookings, rooms are held until ${cutoffHour}:00 WIB on arrival day. Contact reception if arriving later.`}
              </p>
            )}
            <p className="pt-1 print:hidden">
              <a
                href="https://wa.me/6281395343349"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#133C2D] underline underline-offset-2"
              >
                {t.bookingDetail.frontDeskContact} (+62 813-9534-3349)
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BookingDetailPage() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#133C2D] print:bg-white">
      <div className="print:hidden">
        <PublicHeader />
      </div>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 print:py-4">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-2xl border border-[#E6E1D6] bg-white" />
          }
        >
          <BookingDetailContent />
        </Suspense>
      </main>
    </div>
  );
}
