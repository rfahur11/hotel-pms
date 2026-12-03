'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  ClipboardList,
  MessageCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';
import { WalkInBookingModal } from '@/components/WalkInBookingModal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrencyIDR } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useOnDataInvalidated } from '@/hooks/useServerlessLiveSync';

interface BookingRow {
  id: number;
  bookingCode: string;
  guestName: string;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  roomTypeName: string;
  assignedRoomNumber: string | null;
  balanceCents: number | null;
}

interface RoomSummary {
  id: number;
  status: 'CLEAN' | 'DIRTY' | 'OCCUPIED' | 'MAINTENANCE';
}

type StatusFilter =
  | 'ALL'
  | 'ARRIVALS_TODAY'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'CHECKED_OUT';

const FILTER_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'ARRIVALS_TODAY', label: 'Arrivals Today' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'CHECKED_IN', label: 'Checked-In' },
  { key: 'CHECKED_OUT', label: 'Checked-Out' },
];

function statusBadgeClass(status: string) {
  switch (status) {
    case 'CONFIRMED':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'CHECKED_IN':
      return 'border-sky-200 bg-sky-50 text-sky-800';
    case 'CHECKED_OUT':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    case 'CANCELLED':
      return 'border-rose-200 bg-rose-50 text-rose-800';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-800';
  }
}

export default function PmsDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [todayIso, setTodayIso] = useState<string>('');
  const [googleReviewUrl, setGoogleReviewUrl] = useState<string>('');
  const [hotelName, setHotelName] = useState<string>('Hotel Paradise Sidareja');

  const loadData = useCallback(async (silent = false) => {
    if (silent) {
      window.dispatchEvent(
        new CustomEvent('paradise:pms-sync', { detail: { syncing: true } })
      );
    } else {
      setLoading(true);
      setError(null);
    }
    try {
      const [bRes, rRes, sRes] = await Promise.all([
        fetch('/api/pms/bookings', { cache: 'no-store' }),
        fetch('/api/pms/rooms', { cache: 'no-store' }),
        fetch('/api/pms/settings', { cache: 'no-store' }),
      ]);
      const bJson = await bRes.json();
      const rJson = await rRes.json();
      const sJson = sRes.ok ? await sRes.json() : null;
      if (!bRes.ok) throw new Error(bJson?.message ?? `Bookings HTTP ${bRes.status}`);
      if (!rRes.ok) throw new Error(rJson?.message ?? `Rooms HTTP ${rRes.status}`);
      setBookings(bJson.bookings ?? []);
      setRooms(rJson.rooms ?? []);
      if (sJson?.settings) {
        setGoogleReviewUrl(sJson.settings.googleReviewUrl ?? '');
        if (sJson.settings.hotelName) setHotelName(sJson.settings.hotelName);
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Failed to load PMS data.');
      }
    } finally {
      if (silent) {
        window.dispatchEvent(
          new CustomEvent('paradise:pms-sync', { detail: { syncing: false } })
        );
      } else {
        setLoading(false);
      }
    }
  }, []);

  // Automatically refresh live bookings silently when Smart Delta-Sync or cross-tab broadcast fires
  useOnDataInvalidated(useCallback(() => loadData(true), [loadData]));

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setTodayIso(new Date().toISOString().slice(0, 10));
    });
    let cancelled = false;
    void (async () => {
      try {
        const [bRes, rRes, sRes] = await Promise.all([
          fetch('/api/pms/bookings'),
          fetch('/api/pms/rooms'),
          fetch('/api/pms/settings'),
        ]);
        const bJson = await bRes.json();
        const rJson = await rRes.json();
        const sJson = sRes.ok ? await sRes.json() : null;
        if (cancelled) return;
        if (!bRes.ok) throw new Error(bJson?.message ?? `Bookings HTTP ${bRes.status}`);
        if (!rRes.ok) throw new Error(rJson?.message ?? `Rooms HTTP ${rRes.status}`);
        setBookings(bJson.bookings ?? []);
        setRooms(rJson.rooms ?? []);
        if (sJson?.settings) {
          setGoogleReviewUrl(sJson.settings.googleReviewUrl ?? '');
          if (sJson.settings.hotelName) setHotelName(sJson.settings.hotelName);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load PMS data.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const filteredBookings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter === 'ARRIVALS_TODAY') {
        if (!todayIso || b.checkInDate !== todayIso || b.status === 'CANCELLED') {
          return false;
        }
      } else if (statusFilter !== 'ALL' && b.status !== statusFilter) {
        return false;
      }

      if (!query) return true;
      return (
        b.bookingCode.toLowerCase().includes(query) ||
        b.guestName.toLowerCase().includes(query) ||
        (b.guestPhone ?? '').toLowerCase().includes(query)
      );
    });
  }, [bookings, searchQuery, statusFilter, todayIso]);

  const cleanCount = rooms.filter((r) => r.status === 'CLEAN').length;
  const dirtyCount = rooms.filter((r) => r.status === 'DIRTY').length;
  const occupiedCount = Math.max(
    rooms.filter((r) => r.status === 'OCCUPIED').length,
    bookings.filter((b) => b.status === 'CHECKED_IN').length,
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PmsNav />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Front Desk Operations
            </h1>
            <p className="text-xs text-slate-600">
              Reservations, check-in room assignment, walk-ins, and folio settlement.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadData()}
              className="gap-1.5 border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <WalkInBookingModal
              onCreated={() => {
                void loadData();
                router.refresh();
              }}
            />
          </div>
        </div>

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-600">Total Reservations</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900">
              {bookings.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-600">Occupied Rooms</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-sky-700">
              {occupiedCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-600">Clean &amp; Ready</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700">
              {cleanCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium text-slate-600">
              Dirty (Housekeeping)
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-700">
              {dirtyCount}
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, guest name, or phone..."
              className="pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusFilter(opt.key)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[var(--brand-accent)] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {loading && (
          <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-5">
            <div className="flex items-center gap-2.5 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadData()}
              className="border-rose-300 bg-white text-rose-800 hover:bg-rose-100"
            >
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <ClipboardList className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-800">
              No reservations yet
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Create a walk-in booking or wait for online guest reservations.
            </p>
          </div>
        )}

        {!loading && !error && bookings.length > 0 && filteredBookings.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <ClipboardList className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-800">
              No matching reservations
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Adjust your search query or status filter to view other bookings.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
              }}
              className="mt-4"
            >
              Clear Filters
            </Button>
          </div>
        )}

        {!loading && !error && filteredBookings.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-100/80 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Guest</th>
                  <th className="px-4 py-3 font-semibold">Room Type</th>
                  <th className="px-4 py-3 font-semibold">Dates</th>
                  <th className="px-4 py-3 font-semibold">Room</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Balance</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                      {b.bookingCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{b.guestName}</p>
                      {b.guestPhone && (
                        <p className="font-mono text-[11px] text-slate-600">
                          {b.guestPhone}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{b.roomTypeName}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      {b.checkInDate} → {b.checkOutDate}
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-slate-800">
                      {b.assignedRoomNumber ? `#${b.assignedRoomNumber}` : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={cn(
                          'font-mono text-[11px] font-medium',
                          statusBadgeClass(b.status),
                        )}
                      >
                        {b.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {formatCurrencyIDR(b.balanceCents ?? 0)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {b.status === 'CHECKED_OUT' && googleReviewUrl && b.guestPhone && (
                          <a
                            href={`https://wa.me/${b.guestPhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                              `Halo ${b.guestName}, terima kasih telah menginap di ${hotelName}. Kami sangat menghargai ulasan Anda di Google: ${googleReviewUrl}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(
                              buttonVariants({ size: 'xs', variant: 'outline' }),
                              'gap-1 border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
                            )}
                          >
                            <MessageCircle className="h-3 w-3" />
                            Minta Ulasan Google (WA)
                          </a>
                        )}
                        <Link
                          href={`/pms/folios/${b.id}`}
                          className={cn(
                            buttonVariants({ size: 'xs' }),
                            'gap-1 bg-slate-900 text-white hover:bg-slate-800',
                          )}
                        >
                          Manage
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
