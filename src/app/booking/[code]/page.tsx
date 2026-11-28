'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';
import { formatCurrencyIDR } from '@/lib/format';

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

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<BookingDetailResponse | null>(null);

  const loadBooking = useCallback(async () => {
    if (!contact) {
      setError('Contact verification query parameter is required.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/bookings/${encodeURIComponent(code)}?contact=${encodeURIComponent(contact)}`
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message ?? `HTTP ${res.status}`);
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch booking.');
    } finally {
      setLoading(false);
    }
  }, [code, contact]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!contact) {
        if (!cancelled) {
          setError('Contact verification query parameter is required.');
          setLoading(false);
        }
        return;
      }
      try {
        const res = await fetch(
          `/api/bookings/${encodeURIComponent(code)}?contact=${encodeURIComponent(contact)}`
        );
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          throw new Error(json?.message ?? `HTTP ${res.status}`);
        }
        setData(json);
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
  }, [code, contact]);

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-xl border border-stone-200 bg-white" />
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-red-700" />
          <div>
            <h1 className="text-sm font-semibold text-red-900">
              Booking lookup failed
            </h1>
            <p className="mt-1 text-xs text-red-700">{error}</p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => void loadBooking()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
              <Link
                href="/booking/lookup"
                className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white"
              >
                Try Another Code
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { booking, folio } = data;
  const isPending = booking.status === 'PENDING_PAYMENT';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              {isPending ? (
                <Clock className="h-5 w-5 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              )}
              <span className="font-mono text-lg font-semibold text-stone-900">
                {booking.bookingCode}
              </span>
            </div>
            <p className="mt-1 text-sm text-stone-600">
              Guest: {booking.guestName} · {booking.roomType?.name ?? 'Room'}
            </p>
          </div>
          <div className="flex gap-2">
            <span className="rounded-md bg-stone-100 px-2.5 py-1 font-mono text-xs font-semibold text-stone-800">
              {booking.status}
            </span>
            <span className="rounded-md bg-stone-900 px-2.5 py-1 font-mono text-xs font-semibold text-white">
              {booking.paymentStatus}
            </span>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-stone-100 pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-stone-500">Check-in</dt>
            <dd className="mt-1 font-mono font-medium">{booking.checkInDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Check-out</dt>
            <dd className="mt-1 font-mono font-medium">{booking.checkOutDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Payment Method</dt>
            <dd className="mt-1 font-mono font-medium">{booking.paymentMethod}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Assigned Room</dt>
            <dd className="mt-1 font-mono font-medium">
              {booking.assignedRoom ? `#${booking.assignedRoom.roomNumber}` : 'At Check-in'}
            </dd>
          </div>
        </dl>
      </div>

      {folio && (
        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <h2 className="text-base font-semibold text-stone-900">Guest Folio</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Room Charges ({booking.nightsCount} nights)</dt>
              <dd className="font-mono">{formatCurrencyIDR(folio.roomTotalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Extras</dt>
              <dd className="font-mono">{formatCurrencyIDR(folio.extrasTotalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Paid</dt>
              <dd className="font-mono text-emerald-700">
                -{formatCurrencyIDR(folio.paidTotalCents)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2 font-semibold">
              <dt>Remaining Balance</dt>
              <dd className="font-mono">{formatCurrencyIDR(folio.balanceCents)}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}

export default function BookingDetailPage() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-6 py-10">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-xl border border-stone-200 bg-white" />
          }
        >
          <BookingDetailContent />
        </Suspense>
      </main>
    </div>
  );
}
