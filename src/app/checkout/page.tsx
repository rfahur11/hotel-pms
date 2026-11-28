'use client';

import { Suspense, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  CreditCard,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { PublicHeader } from '@/components/PublicHeader';
import { formatCurrencyIDR } from '@/lib/format';

function CheckoutForm() {
  const router = useRouter();
  const sp = useSearchParams();

  const roomTypeId = Number(sp.get('roomTypeId') ?? '0');
  const roomName = sp.get('roomName') ?? 'Selected Room';
  const checkInDate = sp.get('checkIn') ?? '';
  const checkOutDate = sp.get('checkOut') ?? '';
  const guestsCount = Number(sp.get('guests') ?? '1');
  const nightsCount = Number(sp.get('nights') ?? '1');
  const totalAmount = Number(sp.get('total') ?? '0');

  const idempotencyKeyRef = useRef<string | null>(null);

  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'PAY_AT_HOTEL'>(
    'PAY_AT_HOTEL'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!roomTypeId || !checkInDate || !checkOutDate) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <p className="text-sm text-stone-700">
          Missing reservation parameters. Start from the room availability search.
        </p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = `book-${crypto.randomUUID()}`;
    }
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomTypeId,
          checkInDate,
          checkOutDate,
          guestsCount,
          guestName,
          guestEmail,
          guestPhone,
          paymentMethod,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message ?? `Booking failed (HTTP ${res.status})`);
      }
      router.push(
        `/booking/${encodeURIComponent(data.bookingCode)}?contact=${encodeURIComponent(
          guestEmail
        )}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking submission failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-stone-200 bg-white p-6 lg:col-span-7"
      >
        <div>
          <h1 className="text-xl font-semibold text-stone-900">Guest Details</h1>
          <p className="mt-1 text-xs text-stone-500">
            Exact room number is assigned by the front desk upon check-in.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-700">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Budi Santoso"
              className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="budi@example.com"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-stone-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">
                Phone Number
              </label>
              <input
                type="tel"
                required
                minLength={6}
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+628123456789"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm focus:border-stone-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-stone-900">Payment Method</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('PAY_AT_HOTEL')}
              className={`rounded-lg border p-4 text-left transition ${
                paymentMethod === 'PAY_AT_HOTEL'
                  ? 'border-stone-900 bg-stone-50'
                  : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-medium text-stone-900">
                <Building2 className="h-4 w-4" />
                Pay at Hotel
              </div>
              <p className="mt-1 text-xs text-stone-600">
                Confirmed immediately. Settle Cash, EDC, or QRIS at check-in before 18:00.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('ONLINE')}
              className={`rounded-lg border p-4 text-left transition ${
                paymentMethod === 'ONLINE'
                  ? 'border-stone-900 bg-stone-50'
                  : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-medium text-stone-900">
                <CreditCard className="h-4 w-4" />
                Online Payment
              </div>
              <p className="mt-1 text-xs text-stone-600">
                15-minute inventory hold while waiting for payment gateway confirmation.
              </p>
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-stone-800 disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Confirming Reservation...' : 'Confirm Reservation'}
        </button>
      </form>

      <aside className="h-fit rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5">
        <h2 className="text-base font-semibold text-stone-900">Stay Summary</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone-500">Room Type</dt>
            <dd className="font-medium text-stone-900">{roomName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-500">Check-in</dt>
            <dd className="font-mono text-stone-900">{checkInDate}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-500">Check-out</dt>
            <dd className="font-mono text-stone-900">{checkOutDate}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-500">Duration</dt>
            <dd className="font-mono text-stone-900">{nightsCount} nights</dd>
          </div>
          <div className="flex justify-between border-t border-stone-200 pt-3">
            <dt className="font-semibold text-stone-900">Estimated Total</dt>
            <dd className="font-mono text-base font-semibold text-stone-900">
              {formatCurrencyIDR(totalAmount)}
            </dd>
          </div>
        </dl>
        <div className="mt-5 flex items-center gap-2 rounded-lg bg-stone-50 p-3 text-xs text-stone-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-stone-700" />
          <span>Protected by transactional room-lock & idempotency guard.</span>
        </div>
      </aside>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-xl border border-stone-200 bg-white" />
          }
        >
          <CheckoutForm />
        </Suspense>
      </main>
    </div>
  );
}
