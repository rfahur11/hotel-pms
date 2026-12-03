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
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatCurrencyIDR } from '@/lib/format';
import { saveRecentBooking, useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { broadcastParadiseSync } from '@/lib/broadcast';

function CheckoutForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const { locale } = useLanguage();
  const isId = locale === 'id';

  const roomTypeId = Number(sp.get('roomTypeId') ?? '0');
  const roomName =
    sp.get('roomName') ?? (isId ? 'Kamar Pilihan' : 'Selected Room');
  const checkInDate = sp.get('checkIn') ?? '';
  const checkOutDate = sp.get('checkOut') ?? '';
  const guestsCount = Number(sp.get('guests') ?? '1');
  const roomsCount = Math.max(1, Number(sp.get('rooms') ?? '1'));
  const nightsCount = Math.max(1, Number(sp.get('nights') ?? '1'));
  const totalAmount = Number(sp.get('total') ?? '0');
  const rateParam = Number(sp.get('rate') ?? '0');
  const unitRate =
    rateParam > 0
      ? rateParam
      : totalAmount > 0
        ? Math.round(totalAmount / Math.max(1, nightsCount * roomsCount))
        : 0;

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
      <Card>
        <CardContent className="p-8 text-center text-sm text-muted-foreground">
          {isId
            ? 'Parameter reservasi tidak lengkap. Silakan mulai dari pencarian ketersediaan kamar.'
            : 'Missing reservation parameters. Start from the room availability search.'}
        </CardContent>
      </Card>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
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
        throw new Error(
          data?.message ??
            (isId
              ? `Pemesanan gagal (HTTP ${res.status})`
              : `Booking failed (HTTP ${res.status})`)
        );
      }
      broadcastParadiseSync('booking');
      saveRecentBooking({
        code: data.bookingCode,
        contact: guestEmail || guestPhone,
      });
      router.push(
        `/booking/${encodeURIComponent(data.bookingCode)}?contact=${encodeURIComponent(
          guestEmail
        )}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal memproses reservasi.'
            : 'Booking submission failed.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const nightLabel = isId
    ? 'malam'
    : nightsCount === 1
      ? 'night'
      : 'nights';

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="font-serif text-2xl">
            {isId ? 'Detail Tamu' : 'Guest Details'}
          </CardTitle>
          <CardDescription>
            {isId
              ? 'Nomor kamar fisik akan disiapkan oleh resepsionis saat check-in.'
              : 'Exact room number is assigned by the front desk upon check-in.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="guest-name">
                  {isId ? 'Nama Lengkap' : 'Full Name'}
                </Label>
                <Input
                  id="guest-name"
                  type="text"
                  required
                  minLength={2}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Budi Santoso"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="guest-email">
                    {isId ? 'Alamat Email' : 'Email Address'}
                  </Label>
                  <Input
                    id="guest-email"
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="budi@example.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="guest-phone">
                    {isId ? 'Nomor WhatsApp' : 'Phone Number'}
                  </Label>
                  <Input
                    id="guest-phone"
                    type="tel"
                    required
                    minLength={6}
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+628123456789"
                    className="font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label>{isId ? 'Metode Pembayaran' : 'Payment Method'}</Label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('PAY_AT_HOTEL')}
                  className={cn(
                    'rounded-lg border p-4 text-left transition',
                    paymentMethod === 'PAY_AT_HOTEL'
                      ? 'border-primary bg-accent/50 ring-1 ring-primary'
                      : 'border-border hover:bg-secondary/50'
                  )}
                >
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Building2 className="h-4 w-4" />
                    {isId ? 'Bayar di Hotel' : 'Pay at Hotel'}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {isId
                      ? 'Terkonfirmasi langsung. Bayar tunai, EDC, atau QRIS saat check-in.'
                      : 'Confirmed immediately. Settle via Cash, EDC, or QRIS at check-in.'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('ONLINE')}
                  className={cn(
                    'rounded-lg border p-4 text-left transition',
                    paymentMethod === 'ONLINE'
                      ? 'border-primary bg-accent/50 ring-1 ring-primary'
                      : 'border-border hover:bg-secondary/50'
                  )}
                >
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <CreditCard className="h-4 w-4" />
                    {isId ? 'Pembayaran Online' : 'Online Payment'}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {isId
                      ? 'Kamar ditahan 15 menit untuk Anda selagi menyelesaikan pembayaran.'
                      : '15-minute room hold while you complete your online payment.'}
                  </p>
                </button>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="w-full gap-2"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? isId
                  ? 'Memproses Pesanan...'
                  : 'Confirming Reservation...'
                : paymentMethod === 'ONLINE'
                  ? isId
                    ? 'Lanjut ke Pembayaran'
                    : 'Continue to Payment'
                  : isId
                    ? 'Konfirmasi Pesanan'
                    : 'Confirm Reservation'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="h-fit lg:col-span-5">
        <CardHeader>
          <CardTitle className="font-serif text-xl">
            {isId ? 'Ringkasan Menginap' : 'Stay Summary'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">
                {isId ? 'Tipe Kamar' : 'Room Type'}
              </dt>
              <dd className="font-medium">{roomName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Check-in</dt>
              <dd className="font-mono">{checkInDate}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Check-out</dt>
              <dd className="font-mono">{checkOutDate}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">
                {isId ? 'Durasi' : 'Duration'}
              </dt>
              <dd className="font-mono">
                {nightsCount} {nightLabel}
              </dd>
            </div>
            {unitRate > 0 && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <dt>
                  {formatCurrencyIDR(unitRate)} × {nightsCount} {nightLabel}
                  {roomsCount > 1
                    ? ` × ${roomsCount} ${isId ? 'kamar' : 'rooms'}`
                    : ''}
                </dt>
                <dd className="font-mono text-foreground">
                  {formatCurrencyIDR(totalAmount)}
                </dd>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-3">
              <dt className="font-semibold">
                {isId ? 'Total Pembayaran' : 'Total Payment'}
              </dt>
              <dd className="font-mono text-base font-semibold">
                {formatCurrencyIDR(totalAmount)}
              </dd>
            </div>
          </dl>
          <div className="mt-5 flex items-center gap-2 rounded-lg bg-secondary p-3 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <span>
              {isId
                ? 'Kamar dikunci instan untuk Anda · Tanpa biaya tersembunyi'
                : 'Instant room lock guaranteed · No hidden fees'}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-secondary/30">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
          }
        >
          <CheckoutForm />
        </Suspense>
      </main>
    </div>
  );
}
