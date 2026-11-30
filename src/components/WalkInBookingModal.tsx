'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BedDouble, Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatCurrencyIDR, getDefaultStayDates } from '@/lib/format';
import { broadcastParadiseSync } from '@/lib/broadcast';

export interface LockedRoomTarget {
  id: number;
  roomNumber: string;
  roomTypeId: number;
  roomTypeName: string;
  baseRateCents: number;
}

interface RoomTypeOption {
  id: number;
  name: string;
  baseRateCents: number;
  maxGuests: number;
  isActive: boolean;
}

type PaymentUiOption = 'PAY_AT_HOTEL' | 'BANK_TRANSFER' | 'PARTIAL_DEPOSIT';

const PAYMENT_OPTIONS: Array<{
  value: PaymentUiOption;
  label: string;
  apiMethod: 'PAY_AT_HOTEL' | 'ONLINE';
}> = [
  {
    value: 'PAY_AT_HOTEL',
    label: 'Pay at Hotel (Cash / QRIS)',
    apiMethod: 'PAY_AT_HOTEL',
  },
  {
    value: 'BANK_TRANSFER',
    label: 'Bank Transfer',
    apiMethod: 'ONLINE',
  },
  {
    value: 'PARTIAL_DEPOSIT',
    label: 'DP / Partial Deposit',
    apiMethod: 'PAY_AT_HOTEL',
  },
];

interface WalkInBookingModalProps {
  onCreated: () => void;
  lockedRoom?: LockedRoomTarget | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}

export function WalkInBookingModal({
  onCreated,
  lockedRoom = null,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
}: WalkInBookingModalProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [roomTypes, setRoomTypes] = useState<RoomTypeOption[]>([]);
  const [roomTypeId, setRoomTypeId] = useState<string>('');
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [guestsCount, setGuestsCount] = useState(2);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [paymentOption, setPaymentOption] = useState<PaymentUiOption>('PAY_AT_HOTEL');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idemRef = useRef<string | null>(null);

  useEffect(() => {
    const defaults = getDefaultStayDates();
    const raf = window.requestAnimationFrame(() => {
      setCheckInDate(defaults.checkIn);
      setCheckOutDate(defaults.checkOut);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!isOpen || lockedRoom || roomTypes.length > 0) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/room-types');
        const json = await res.json();
        if (cancelled || !res.ok) return;
        const active = (json.roomTypes ?? []).filter((r: RoomTypeOption) => r.isActive);
        setRoomTypes(active);
        if (active.length > 0) setRoomTypeId(String(active[0].id));
      } catch {
        // Handled on submit if empty
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, lockedRoom, roomTypes.length]);

  const selectedRoom = useMemo(
    () => roomTypes.find((rt) => String(rt.id) === roomTypeId) ?? null,
    [roomTypes, roomTypeId],
  );

  const activeRoomTypeId = lockedRoom ? lockedRoom.roomTypeId : Number(roomTypeId);
  const activeRateCents = lockedRoom
    ? lockedRoom.baseRateCents
    : (selectedRoom?.baseRateCents ?? 0);

  const selectedPayment = useMemo(
    () => PAYMENT_OPTIONS.find((opt) => opt.value === paymentOption) ?? PAYMENT_OPTIONS[0],
    [paymentOption],
  );

  const nightsCount = useMemo(() => {
    if (!checkInDate || !checkOutDate) return 1;
    const start = new Date(`${checkInDate}T00:00:00`);
    const end = new Date(`${checkOutDate}T00:00:00`);
    const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    return Number.isFinite(diff) && diff > 0 ? diff : 1;
  }, [checkInDate, checkOutDate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    if (!idemRef.current) {
      idemRef.current = `walkin-${crypto.randomUUID()}`;
    }

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomTypeId: activeRoomTypeId,
          checkInDate,
          checkOutDate,
          guestsCount: Number(guestsCount),
          guestName,
          guestEmail: guestEmail.trim() || 'walkin@hotel.local',
          guestPhone,
          paymentMethod: selectedPayment.apiMethod,
          idempotencyKey: idemRef.current,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);

      if (lockedRoom) {
        const checkInRes = await fetch(`/api/pms/bookings/${json.id}/check-in`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId: lockedRoom.id }),
        });
        const checkInJson = await checkInRes.json();
        if (!checkInRes.ok) {
          throw new Error(
            checkInJson?.message ??
              `Booking created (${json.bookingCode}), but room check-in failed.`,
          );
        }
      }

      idemRef.current = null;
      setGuestName('');
      setGuestEmail('');
      setGuestPhone('');
      setOpen(false);
      broadcastParadiseSync('booking');
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {!hideTrigger && (
        <DialogTrigger
          render={
            <Button
              type="button"
              className="gap-1.5 bg-[var(--brand-accent)] text-xs text-white hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Walk-in Booking
            </Button>
          }
        />
      )}
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {lockedRoom
              ? `Walk-in Booking · Room #${lockedRoom.roomNumber}`
              : 'New Walk-in / WhatsApp Booking'}
          </DialogTitle>
          <DialogDescription>
            {lockedRoom
              ? `Record guest details and check them directly into Room #${lockedRoom.roomNumber}.`
              : 'Record direct walk-in or WhatsApp reservations for instant front-desk room assignment.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {lockedRoom ? (
            <div className="space-y-1">
              <Label>Assigned Physical Room</Label>
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2 font-medium text-[#133C2D]">
                  <BedDouble className="h-4 w-4 shrink-0" />
                  <span className="font-mono font-semibold">
                    Room #{lockedRoom.roomNumber}
                  </span>
                </div>
                <span className="text-slate-700">
                  {lockedRoom.roomTypeName} —{' '}
                  <span className="font-mono font-medium">
                    {formatCurrencyIDR(lockedRoom.baseRateCents)} / night
                  </span>
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <Label>Room Type</Label>
              <Select value={roomTypeId} onValueChange={(v) => v && setRoomTypeId(v)}>
                <SelectTrigger className="w-full text-xs">
                  <span className="truncate">
                    {selectedRoom
                      ? `${selectedRoom.name} — ${formatCurrencyIDR(selectedRoom.baseRateCents)} / night`
                      : 'Select room type'}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {roomTypes.map((rt) => (
                    <SelectItem key={rt.id} value={String(rt.id)}>
                      {rt.name} — {formatCurrencyIDR(rt.baseRateCents)} / night
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="wi-in">Check-in</Label>
              <Input
                id="wi-in"
                type="date"
                required
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="wi-out">Check-out</Label>
              <Input
                id="wi-out"
                type="date"
                required
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="wi-name">Guest Name</Label>
              <Input
                id="wi-name"
                required
                minLength={2}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Siti Aminah"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="wi-phone">Phone / WhatsApp</Label>
              <Input
                id="wi-phone"
                required
                minLength={6}
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+62812..."
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="wi-email">
                Email <span className="font-normal text-slate-500">(Optional)</span>
              </Label>
              <Input
                id="wi-email"
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="guest@example.com"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="wi-guests">Guests</Label>
              <Input
                id="wi-guests"
                type="number"
                required
                min={1}
                max={10}
                value={guestsCount}
                onChange={(e) => setGuestsCount(Number(e.target.value))}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Payment Method</Label>
            <Select
              value={paymentOption}
              onValueChange={(v) => v && setPaymentOption(v as PaymentUiOption)}
            >
              <SelectTrigger className="w-full text-xs">
                <SelectValue>{selectedPayment.label}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {activeRateCents > 0 && (
            <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
              <span className="text-slate-700">
                {nightsCount} {nightsCount === 1 ? 'night' : 'nights'} ×{' '}
                <span className="font-mono">{formatCurrencyIDR(activeRateCents)}</span>
              </span>
              <span className="font-mono font-semibold text-[#133C2D]">
                Total {formatCurrencyIDR(nightsCount * activeRateCents)}
              </span>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-[var(--brand-accent)] text-white hover:opacity-90"
            >
              {submitting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {lockedRoom ? 'Confirm & Check-In' : 'Create Reservation'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
