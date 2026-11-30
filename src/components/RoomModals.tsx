'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { RoomTypeAvailabilityItem } from '@/components/RoomsCarousel';
import { formatCurrencyIDR } from '@/lib/format';
import {
  buildRoomBookingWhatsAppMessage,
  saveRecentBooking,
  useLanguage,
} from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface RoomDetailsModalProps {
  room: RoomTypeAvailabilityItem | null;
  onClose: () => void;
  onBookNow: (room: RoomTypeAvailabilityItem) => void;
}

export function RoomDetailsModal({
  room,
  onClose,
  onBookNow,
}: RoomDetailsModalProps) {
  const { t } = useLanguage();
  const gallery = room?.images ?? [];

  return (
    <Dialog open={Boolean(room)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {room && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-2">
                <DialogTitle className="font-serif text-2xl">
                  {room.name}
                </DialogTitle>
                {room.category && (
                  <Badge variant="secondary">{room.category}</Badge>
                )}
              </div>
              <DialogDescription>{room.description}</DialogDescription>
            </DialogHeader>

            {gallery.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {gallery.map((src, i) => (
                  <div
                    key={`${src}-${i}`}
                    className="aspect-[16/10] overflow-hidden rounded-lg border border-border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${room.name} view ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-secondary/40 p-3 text-center text-xs">
              <div>
                <p className="text-muted-foreground">{t.modals.size}</p>
                <p className="mt-0.5 font-mono font-semibold">
                  {room.sizeSqm ? `${room.sizeSqm} m²` : '-'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t.modals.bed}</p>
                <p className="mt-0.5 font-medium">{room.bedType ?? '-'}</p>
              </div>
              <div>
                <p className="text-muted-foreground">{t.modals.maxGuests}</p>
                <p className="mt-0.5 font-mono font-semibold">
                  {t.rooms.max} {room.maxGuests}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Included Amenities
              </p>
              <ul className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                {room.amenities.map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-1 rounded-lg border border-border bg-secondary/30 p-3 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <Clock className="h-3.5 w-3.5" />
                Check-in & Policy
              </p>
              <p>Check-in from 14:00 WIB · Check-out until 12:00 WIB.</p>
              <p>Pay-at-Hotel reservations held until 18:00 WIB on arrival date.</p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button
                type="button"
                disabled={room.availableRooms < 1}
                onClick={() => {
                  onClose();
                  onBookNow(room);
                }}
                className="bg-[#133C2D] text-white hover:bg-[#0F2D25]"
              >
                Book Now · {formatCurrencyIDR(room.baseRateCents)}/night
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface QuickBookModalProps {
  room: RoomTypeAvailabilityItem | null;
  checkIn: string;
  checkOut: string;
  adults: number;
  childrenCount: number;
  roomsCount: number;
  onClose: () => void;
}

export function QuickBookModal({
  room,
  checkIn,
  checkOut,
  adults,
  childrenCount,
  roomsCount,
  onClose,
}: QuickBookModalProps) {
  const router = useRouter();
  const idempotencyKeyRef = useRef<string | null>(null);
  const { locale, t } = useLanguage();
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'PAY_AT_HOTEL' | 'ONLINE'>(
    'PAY_AT_HOTEL'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!room) return;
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
          roomTypeId: room.id,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          guestsCount: Math.max(1, Math.min(10, adults + childrenCount)),
          guestName,
          guestEmail,
          guestPhone,
          paymentMethod,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      saveRecentBooking({
        code: json.bookingCode,
        contact: guestEmail || guestPhone,
      });
      router.push(
        `/booking/${encodeURIComponent(json.bookingCode)}?contact=${encodeURIComponent(
          guestEmail
        )}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reservation failed.');
    } finally {
      setSubmitting(false);
    }
  }

  function openWhatsApp() {
    if (!room) return;
    const msg = buildRoomBookingWhatsAppMessage({
      locale,
      hotelName: 'Hotel Paradise Sidareja',
      bookingCode: 'DIRECT-WA',
      roomName: `${room.name} (${roomsCount} ${roomsCount === 1 ? t.catalog.room : t.catalog.rooms})`,
      checkIn,
      checkOut,
      nights: room.nightsCount,
      guests: adults + childrenCount,
      guestName: guestName || '-',
      totalFormatted: formatCurrencyIDR(room.totalAmountCents * roomsCount),
    });
    window.open(
      `https://wa.me/6281395343349?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer',
    );
  }

  return (
    <Dialog open={Boolean(room)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        {room && (
          <>
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl">
                {t.modals.instantTitle}
              </DialogTitle>
              <DialogDescription>
                {room.name} · {checkIn} → {checkOut} ({room.nightsCount}{' '}
                {room.nightsCount === 1 ? t.rooms.night : t.rooms.nights})
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Stay Configuration</span>
                <span className="font-mono font-medium">
                  {adults}A, {childrenCount}C, {roomsCount}R
                </span>
              </div>
              <div className="mt-1.5 flex justify-between border-t border-border pt-1.5 font-semibold">
                <span>Estimated Total</span>
                <span className="font-mono text-sm">
                  {formatCurrencyIDR(room.totalAmountCents * roomsCount)}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="qb-name">Full Name</Label>
                <Input
                  id="qb-name"
                  required
                  minLength={2}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Budi Santoso"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="qb-email">Email</Label>
                  <Input
                    id="qb-email"
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="budi@mail.com"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="qb-phone">WhatsApp / Phone</Label>
                  <Input
                    id="qb-phone"
                    type="tel"
                    required
                    minLength={6}
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+62812..."
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['PAY_AT_HOTEL', 'ONLINE'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-left text-xs font-medium transition',
                      paymentMethod === method
                        ? 'border-primary bg-accent/60 ring-1 ring-primary'
                        : 'border-border hover:bg-secondary/50'
                    )}
                  >
                    {method === 'PAY_AT_HOTEL' ? 'Pay at Hotel' : 'Online Payment'}
                  </button>
                ))}
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Protected by transactional room lock & idempotency.
              </p>

              <DialogFooter className="flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={openWhatsApp}
                  className="gap-1.5 text-xs"
                >
                  Confirm via WhatsApp
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="gap-1.5 bg-[#133C2D] text-xs text-white hover:bg-[#0F2D25]"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Submit Reservation
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
