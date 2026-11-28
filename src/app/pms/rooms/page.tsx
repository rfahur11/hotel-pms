'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BedDouble, RefreshCw } from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';

interface RoomRow {
  id: number;
  roomNumber: string;
  floor: number;
  status: 'CLEAN' | 'DIRTY' | 'OCCUPIED' | 'MAINTENANCE';
  roomTypeName: string;
}

const STATUS_BADGE: Record<RoomRow['status'], string> = {
  CLEAN: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  DIRTY: 'bg-amber-50 text-amber-800 border-amber-200',
  OCCUPIED: 'bg-sky-50 text-sky-800 border-sky-200',
  MAINTENANCE: 'bg-red-50 text-red-800 border-red-200',
};

export default function PmsRoomsBoardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/pms/rooms');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? `HTTP ${res.status}`);
      setRooms(data.rooms ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load rooms.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/rooms');
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data?.message ?? `HTTP ${res.status}`);
        setRooms(data.rooms ?? []);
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
      setRooms((prev) =>
        prev.map((r) => (r.id === roomId ? { ...r, status } : r))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <PmsNav />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Housekeeping & Room Board</h1>
            <p className="text-xs text-stone-500">
              Live physical room readiness across all floors.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadRooms()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {loading && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-xl border border-stone-200 bg-white"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadRooms()}
              className="rounded border border-red-300 bg-white px-3 py-1 font-medium"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && rooms.length === 0 && (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
            <BedDouble className="mx-auto h-7 w-7 text-stone-400" />
            <p className="mt-2 text-sm font-medium">No physical rooms configured</p>
          </div>
        )}

        {!loading && !error && rooms.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-lg font-semibold">
                      #{room.roomNumber}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${STATUS_BADGE[room.status]}`}
                    >
                      {room.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">{room.roomTypeName}</p>
                  <p className="font-mono text-[11px] text-stone-400">
                    Floor {room.floor}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-stone-100 pt-3">
                  {(['CLEAN', 'DIRTY', 'MAINTENANCE'] as const).map((target) => (
                    <button
                      key={target}
                      type="button"
                      disabled={updatingId === room.id || room.status === target}
                      onClick={() => void setRoomStatus(room.id, target)}
                      className="rounded border border-stone-200 px-2 py-1 font-mono text-[11px] font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                    >
                      {target}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
