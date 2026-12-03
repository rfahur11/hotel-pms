'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Plus,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';
import {
  WalkInBookingModal,
  type LockedRoomTarget,
} from '@/components/WalkInBookingModal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { broadcastParadiseSync } from '@/lib/broadcast';
import { useOnDataInvalidated } from '@/hooks/useServerlessLiveSync';

interface RoomRow {
  id: number;
  roomNumber: string;
  floor: number;
  status: 'CLEAN' | 'DIRTY' | 'OCCUPIED' | 'MAINTENANCE';
  housekeepingStatus: 'CLEAN' | 'DIRTY' | 'OCCUPIED' | 'MAINTENANCE';
  roomTypeId: number;
  roomTypeName: string;
  baseRateCents: number;
  currentBookingId: number | null;
  currentBookingCode: string | null;
  currentGuestName: string | null;
  currentCheckOutDate: string | null;
}

interface UnassignedBookingRow {
  id: number;
  bookingCode: string;
  guestName: string;
  checkInDate: string;
  checkOutDate: string;
  roomTypeId: number;
  roomTypeName: string;
}

const STATUS_BADGE: Record<RoomRow['status'], string> = {
  CLEAN: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  DIRTY: 'border-amber-200 bg-amber-50 text-amber-800',
  OCCUPIED: 'border-emerald-700 bg-emerald-700 text-white',
  MAINTENANCE: 'border-rose-200 bg-rose-50 text-rose-800',
};

const STATUS_ACCENT: Record<RoomRow['status'], string> = {
  CLEAN: 'border-l-emerald-600',
  DIRTY: 'border-l-amber-500',
  OCCUPIED: 'border-l-sky-600',
  MAINTENANCE: 'border-l-rose-500',
};

const SEGMENT_OPTIONS: {
  value: 'CLEAN' | 'DIRTY' | 'MAINTENANCE';
  labelKey: 'clean' | 'dirty' | 'maint';
  activeClass: string;
}[] = [
  {
    value: 'CLEAN',
    labelKey: 'clean',
    activeClass: 'bg-[var(--brand-accent)] text-white shadow-2xs',
  },
  {
    value: 'DIRTY',
    labelKey: 'dirty',
    activeClass: 'bg-amber-600 text-white shadow-2xs',
  },
  {
    value: 'MAINTENANCE',
    labelKey: 'maint',
    activeClass: 'bg-rose-600 text-white shadow-2xs',
  },
];

export default function PmsRoomsBoardPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.pmsRoomBoard;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [unassignedConfirmed, setUnassignedConfirmed] = useState<
    UnassignedBookingRow[]
  >([]);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [bookingRoom, setBookingRoom] = useState<LockedRoomTarget | null>(null);

  const loadRooms = useCallback(async (silent = false) => {
    if (silent) {
      window.dispatchEvent(
        new CustomEvent('paradise:pms-sync', { detail: { syncing: true } })
      );
    } else {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await fetch('/api/pms/rooms', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? `HTTP ${res.status}`);
      setRooms(data.rooms ?? []);
      setUnassignedConfirmed(data.unassignedConfirmed ?? []);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Failed to load rooms.');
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

  // Automatically refresh room board & unassigned confirmed bookings silently when LiveSync signals updates
  useOnDataInvalidated(useCallback(() => loadRooms(true), [loadRooms]));

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/rooms', { cache: 'no-store' });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data?.message ?? `HTTP ${res.status}`);
        setRooms(data.rooms ?? []);
        setUnassignedConfirmed(data.unassignedConfirmed ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load rooms.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function setRoomStatus(roomId: number, status: RoomRow['status']) {
    setUpdatingId(roomId);
    try {
      const res = await fetch(`/api/pms/rooms/${roomId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? `HTTP ${res.status}`);
      broadcastParadiseSync('rooms');
      await loadRooms(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setUpdatingId(null);
    }
  }

  const unassignedSummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of unassignedConfirmed) {
      counts.set(b.roomTypeName, (counts.get(b.roomTypeName) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => `${count}× ${name}`)
      .join(', ');
  }, [unassignedConfirmed]);

  const occupiedCount = useMemo(
    () => rooms.filter((r) => r.status === 'OCCUPIED').length,
    [rooms],
  );
  const cleanCount = useMemo(
    () => rooms.filter((r) => r.status === 'CLEAN').length,
    [rooms],
  );
  const dirtyCount = useMemo(
    () => rooms.filter((r) => r.status === 'DIRTY').length,
    [rooms],
  );

  const floorGroups = useMemo(() => {
    const grouped = new Map<number, RoomRow[]>();
    for (const room of rooms) {
      const list = grouped.get(room.floor) ?? [];
      list.push(room);
      grouped.set(room.floor, list);
    }
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([floor, floorRooms]) => {
        const clean = floorRooms.filter((r) => r.status === 'CLEAN').length;
        const dirty = floorRooms.filter((r) => r.status === 'DIRTY').length;
        const occupied = floorRooms.filter((r) => r.status === 'OCCUPIED').length;
        const maintenance = floorRooms.filter((r) => r.status === 'MAINTENANCE').length;
        return { floor, rooms: floorRooms, clean, dirty, occupied, maintenance };
      });
  }, [rooms]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PmsNav />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {copy.title}
            </h1>
            <p className="text-xs text-slate-600">{copy.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden items-center gap-3 font-mono text-xs text-slate-600 sm:flex">
              <span className="text-emerald-700">
                {cleanCount} {copy.clean}
              </span>
              <span>·</span>
              <span className="text-sky-700">
                {occupiedCount} {copy.occupied}
              </span>
              <span>·</span>
              <span className="text-amber-700">
                {dirtyCount} {copy.dirty}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadRooms()}
              className="gap-1.5 border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {copy.refresh}
            </Button>
          </div>
        </div>

        {/* Unassigned Confirmed Online Bookings Strip */}
        {!loading && !error && unassignedConfirmed.length > 0 && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div className="text-xs text-amber-950">
                <p className="font-semibold">
                  {unassignedConfirmed.length}{' '}
                  {unassignedConfirmed.length === 1
                    ? copy.unassignedSingle
                    : copy.unassignedPlural}{' '}
                  {unassignedSummary}
                </p>
                <p className="mt-0.5 text-amber-800">{copy.unassignedHint}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {unassignedConfirmed.slice(0, 3).map((b) => (
                <Link
                  key={b.id}
                  href={`/pms/folios/${b.id}`}
                  className={cn(
                    buttonVariants({ size: 'xs', variant: 'outline' }),
                    'gap-1 border-amber-400 bg-white font-mono text-[11px] text-amber-950 hover:bg-amber-100',
                  )}
                >
                  {copy.assignBtn} {b.bookingCode}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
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
              onClick={() => void loadRooms()}
              className="border-rose-300 bg-white text-rose-800 hover:bg-rose-100"
            >
              {copy.retry}
            </Button>
          </div>
        )}

        {!loading && !error && rooms.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <BedDouble className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-800">
              {copy.emptyTitle}
            </p>
            <p className="mt-1 text-xs text-slate-600">{copy.emptyDesc}</p>
          </div>
        )}

        {!loading && !error && floorGroups.length > 0 && (
          <div className="space-y-8">
            {floorGroups.map((group) => (
              <section key={group.floor} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {copy.floorPrefix} {group.floor}
                  </h2>
                  <p className="font-mono text-xs text-slate-600">
                    {group.clean} {copy.clean} · {group.dirty} {copy.dirty}
                    {group.occupied > 0 ? ` · ${group.occupied} ${copy.occupied}` : ''}
                    {group.maintenance > 0 ? ` · ${group.maintenance} ${copy.maint}` : ''}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.rooms.map((r) => {
                    const isOccupied = r.status === 'OCCUPIED';
                    const localizedStatus =
                      r.status === 'CLEAN'
                        ? copy.clean
                        : r.status === 'DIRTY'
                          ? copy.dirty
                          : r.status === 'OCCUPIED'
                            ? copy.occupied
                            : copy.maint;
                    return (
                      <div
                        key={r.id}
                        className={cn(
                          'flex flex-col justify-between gap-3 rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-2xs',
                          STATUS_ACCENT[r.status],
                        )}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-mono text-base font-semibold text-slate-900">
                                {copy.roomPrefix} {r.roomNumber}
                              </p>
                              <p className="text-xs text-slate-600">
                                {r.roomTypeName}
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <Badge
                                variant="outline"
                                className={cn(
                                  'font-mono text-[11px] font-semibold uppercase',
                                  STATUS_BADGE[r.status],
                                )}
                              >
                                {localizedStatus}
                              </Badge>
                              {isOccupied && r.housekeepingStatus !== 'OCCUPIED' && (
                                <span className="font-mono text-[10px] text-slate-500">
                                  {copy.hkPrefix}: {r.housekeepingStatus}
                                </span>
                              )}
                            </div>
                          </div>

                          {isOccupied && r.currentGuestName && (
                            <div className="space-y-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-950">
                              <div className="flex items-center justify-between gap-2 font-medium">
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-sky-700" />
                                  <span className="truncate">{r.currentGuestName}</span>
                                </span>
                                {r.currentBookingCode && (
                                  <span className="shrink-0 font-mono text-[10px] font-semibold text-sky-800">
                                    {r.currentBookingCode}
                                  </span>
                                )}
                              </div>
                              {r.currentCheckOutDate && (
                                <p className="pl-5 font-mono text-[11px] text-sky-800">
                                  {copy.outPrefix}: {r.currentCheckOutDate}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          {isOccupied && r.currentBookingId ? (
                            <Link
                              href={`/pms/folios/${r.currentBookingId}`}
                              className={cn(
                                buttonVariants({ size: 'sm' }),
                                'w-full gap-1.5 bg-slate-900 text-xs font-medium text-white hover:bg-slate-800',
                              )}
                            >
                              {copy.viewCheckOut}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          ) : (
                            r.status === 'CLEAN' && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() =>
                                  setBookingRoom({
                                    id: r.id,
                                    roomNumber: r.roomNumber,
                                    roomTypeId: r.roomTypeId,
                                    roomTypeName: r.roomTypeName,
                                    baseRateCents: r.baseRateCents,
                                  })
                                }
                                className="w-full gap-1.5 bg-[var(--brand-accent)] text-xs font-medium text-white hover:opacity-90"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                {copy.bookRoom}
                              </Button>
                            )
                          )}

                          <div
                            role="group"
                            aria-label={`Set status for room ${r.roomNumber}`}
                            className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
                          >
                            {SEGMENT_OPTIONS.map((opt) => {
                              const isActive = r.status === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  disabled={updatingId === r.id || isOccupied}
                                  onClick={() => void setRoomStatus(r.id, opt.value)}
                                  className={cn(
                                    'rounded-md px-2 py-1 text-[11px] font-medium transition-colors disabled:opacity-50',
                                    isActive
                                      ? opt.activeClass
                                      : 'text-slate-600 hover:text-slate-900',
                                  )}
                                >
                                  {copy[opt.labelKey]}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <WalkInBookingModal
        hideTrigger
        lockedRoom={bookingRoom}
        open={bookingRoom !== null}
        onOpenChange={(open) => {
          if (!open) setBookingRoom(null);
        }}
        onCreated={() => {
          setBookingRoom(null);
          void loadRooms();
          router.refresh();
        }}
      />
    </div>
  );
}
