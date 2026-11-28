'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  ClipboardList,
  RefreshCw,
} from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';
import { formatCurrencyIDR } from '@/lib/format';

interface BookingRow {
  id: number;
  bookingCode: string;
  guestName: string;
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

export default function PmsDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bRes, rRes] = await Promise.all([
        fetch('/api/pms/bookings'),
        fetch('/api/pms/rooms'),
      ]);
      const bJson = await bRes.json();
      const rJson = await rRes.json();
      if (!bRes.ok) throw new Error(bJson?.message ?? `Bookings HTTP ${bRes.status}`);
      if (!rRes.ok) throw new Error(rJson?.message ?? `Rooms HTTP ${rRes.status}`);
      setBookings(bJson.bookings ?? []);
      setRooms(rJson.rooms ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PMS data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [bRes, rRes] = await Promise.all([
          fetch('/api/pms/bookings'),
          fetch('/api/pms/rooms'),
        ]);
        const bJson = await bRes.json();
        const rJson = await rRes.json();
        if (cancelled) return;
        if (!bRes.ok) throw new Error(bJson?.message ?? `Bookings HTTP ${bRes.status}`);
        if (!rRes.ok) throw new Error(rJson?.message ?? `Rooms HTTP ${rRes.status}`);
        setBookings(bJson.bookings ?? []);
        setRooms(rJson.rooms ?? []);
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
    };
  }, []);

  const cleanCount = rooms.filter((r) => r.status === 'CLEAN').length;
  const dirtyCount = rooms.filter((r) => r.status === 'DIRTY').length;
  const occupiedCount = rooms.filter((r) => r.status === 'OCCUPIED').length;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <PmsNav />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Front Desk Operations</h1>
            <p className="text-xs text-stone-500">
              Reservations, check-in room assignment, and folio settlement.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-xs text-stone-500">Total Reservations</p>
            <p className="mt-1 font-mono text-2xl font-semibold">{bookings.length}</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-xs text-stone-500">Occupied Rooms</p>
            <p className="mt-1 font-mono text-2xl font-semibold">{occupiedCount}</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-xs text-stone-500">Clean & Ready</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700">
              {cleanCount}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-xs text-stone-500">Dirty (Housekeeping)</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-700">
              {dirtyCount}
            </p>
          </div>
        </section>

        {loading && (
          <div className="h-64 animate-pulse rounded-xl border border-stone-200 bg-white" />
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-5">
            <div className="flex items-center gap-2.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
            <ClipboardList className="mx-auto h-7 w-7 text-stone-400" />
            <p className="mt-2 text-sm font-medium text-stone-800">
              No reservations yet
            </p>
          </div>
        )}

        {!loading && !error && bookings.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Guest</th>
                  <th className="px-4 py-3 font-medium">Room Type</th>
                  <th className="px-4 py-3 font-medium">Dates</th>
                  <th className="px-4 py-3 font-medium">Room</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Balance</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono font-medium">
                      {b.bookingCode}
                    </td>
                    <td className="px-4 py-3">{b.guestName}</td>
                    <td className="px-4 py-3">{b.roomTypeName}</td>
                    <td className="px-4 py-3 font-mono text-stone-600">
                      {b.checkInDate} → {b.checkOutDate}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {b.assignedRoomNumber ? `#${b.assignedRoomNumber}` : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-medium">
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {formatCurrencyIDR(b.balanceCents ?? 0)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/pms/folios/${b.id}`}
                        className="inline-flex items-center gap-1 rounded-md bg-stone-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-stone-800"
                      >
                        Manage
                        <ArrowRight className="h-3 w-3" />
                      </Link>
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
