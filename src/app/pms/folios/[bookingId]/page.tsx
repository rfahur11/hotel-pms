'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle2, Plus, RefreshCw } from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';
import { broadcastParadiseSync } from '@/lib/broadcast';
import { formatCurrencyIDR } from '@/lib/format';

interface FolioDetailPayload {
  booking: {
    id: number;
    bookingCode: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    checkInDate: string;
    checkOutDate: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
  };
  roomType: { name: string } | null;
  assignedRoom: { id: number; roomNumber: string } | null;
  eligibleCleanRooms: Array<{ id: number; roomNumber: string; floor: number }>;
  folio: {
    id: number;
    roomTotalCents: number;
    extrasTotalCents: number;
    paidTotalCents: number;
    balanceCents: number;
    items: Array<{ id: number; description: string; amountCents: number }>;
  } | null;
}

function PmsFolioDetailContent() {
  const params = useParams<{ bookingId: string }>();
  const router = useRouter();
  const bookingId = params.bookingId;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [data, setData] = useState<FolioDetailPayload | null>(null);

  const [selectedRoomId, setSelectedRoomId] = useState<number>(0);
  const [chargeDesc, setChargeDesc] = useState('');
  const [chargeAmount, setChargeAmount] = useState('');
  const [settleMethod, setSettleMethod] = useState<'CASH' | 'EDC' | 'QRIS'>('CASH');
  const [settleAmount, setSettleAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/pms/bookings/${bookingId}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setData(json);
      if (json.eligibleCleanRooms?.length > 0) {
        setSelectedRoomId(json.eligibleCleanRooms[0].id);
      }
      if (json.folio?.balanceCents > 0) {
        setSettleAmount(String(json.folio.balanceCents));
      } else {
        setSettleAmount('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load folio.');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/pms/bookings/${bookingId}`);
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setData(json);
        if (json.eligibleCleanRooms?.length > 0) {
          setSelectedRoomId(json.eligibleCleanRooms[0].id);
        }
        if (json.folio?.balanceCents > 0) {
          setSettleAmount(String(json.folio.balanceCents));
        } else {
          setSettleAmount('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load folio.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  async function runAction(fn: () => Promise<void>) {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await loadDetail();
      broadcastParadiseSync('booking');
      router.refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckIn() {
    await runAction(async () => {
      const res = await fetch(`/api/pms/bookings/${bookingId}/check-in`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: selectedRoomId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
    });
  }

  async function handleCheckOut() {
    await runAction(async () => {
      const res = await fetch(`/api/pms/bookings/${bookingId}/check-out`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
    });
  }

  async function handleAddCharge(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.folio) return;
    await runAction(async () => {
      const res = await fetch(`/api/pms/folios/${data.folio!.id}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: chargeDesc,
          amountCents: Number(chargeAmount),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setChargeDesc('');
      setChargeAmount('');
    });
  }

  async function handleSettle(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.folio) return;
    await runAction(async () => {
      const res = await fetch(`/api/pms/folios/${data.folio!.id}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: settleMethod,
          amountCents: Number(settleAmount),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
    });
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <PmsNav />
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <Link
          href="/pms"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Front Desk
        </Link>

        {loading && (
          <div className="h-64 animate-pulse rounded-xl border border-stone-200 bg-white" />
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadDetail()}
              className="inline-flex items-center gap-1 rounded border border-red-300 bg-white px-3 py-1 font-medium"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {!loading && data && (
          <>
            {actionError && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <section className="rounded-xl border border-stone-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-mono text-lg font-semibold">
                    {data.booking.bookingCode}
                  </h1>
                  <p className="mt-1 text-sm text-stone-600">
                    {data.booking.guestName} ({data.booking.guestPhone}) ·{' '}
                    {data.roomType?.name}
                  </p>
                  <p className="mt-1 font-mono text-xs text-stone-500">
                    {data.booking.checkInDate} → {data.booking.checkOutDate}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-stone-100 px-2.5 py-1 font-mono text-xs font-semibold">
                    {data.booking.status}
                  </span>
                  <span className="rounded bg-stone-900 px-2.5 py-1 font-mono text-xs font-semibold text-white">
                    {data.booking.paymentStatus}
                  </span>
                </div>
              </div>

              {data.booking.status === 'CONFIRMED' && (
                <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-stone-100 pt-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Assign Clean Room
                    </label>
                    <select
                      value={selectedRoomId}
                      onChange={(e) => setSelectedRoomId(Number(e.target.value))}
                      className="mt-1 rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
                    >
                      {data.eligibleCleanRooms.length === 0 && (
                        <option value={0}>No CLEAN rooms available</option>
                      )}
                      {data.eligibleCleanRooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          #{r.roomNumber} (Floor {r.floor})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={busy || selectedRoomId === 0}
                    onClick={() => void handleCheckIn()}
                    className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-40"
                  >
                    Check In Guest
                  </button>
                </div>
              )}

              {data.booking.status === 'CHECKED_IN' && (
                <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
                  <p className="text-xs text-stone-600">
                    Assigned Room:{' '}
                    <span className="font-mono font-semibold text-stone-900">
                      #{data.assignedRoom?.roomNumber ?? '-'}
                    </span>
                  </p>
                  <button
                    type="button"
                    disabled={busy || (data.folio?.balanceCents ?? 0) > 0}
                    onClick={() => void handleCheckOut()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Check Out (Requires 0 Balance)
                  </button>
                </div>
              )}
            </section>

            {data.folio && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-stone-200 bg-white p-6">
                  <h2 className="text-base font-semibold">Folio Ledger</h2>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-stone-600">Room Total</dt>
                      <dd className="font-mono">
                        {formatCurrencyIDR(data.folio.roomTotalCents)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-600">Extras</dt>
                      <dd className="font-mono">
                        {formatCurrencyIDR(data.folio.extrasTotalCents)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-stone-600">Paid</dt>
                      <dd className="font-mono text-emerald-700">
                        -{formatCurrencyIDR(data.folio.paidTotalCents)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-stone-200 pt-2 font-semibold">
                      <dt>Balance Due</dt>
                      <dd className="font-mono">
                        {formatCurrencyIDR(data.folio.balanceCents)}
                      </dd>
                    </div>
                  </dl>

                  {data.folio.items.length > 0 && (
                    <ul className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-xs">
                      {data.folio.items.map((item) => (
                        <li key={item.id} className="flex justify-between text-stone-700">
                          <span>{item.description}</span>
                          <span className="font-mono">
                            {formatCurrencyIDR(item.amountCents)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="space-y-5 rounded-xl border border-stone-200 bg-white p-6">
                  <form onSubmit={handleAddCharge} className="space-y-3">
                    <h3 className="text-sm font-semibold">Add Extra Charge</h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Minibar / Late Checkout"
                        value={chargeDesc}
                        onChange={(e) => setChargeDesc(e.target.value)}
                        className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        required
                        min={1}
                        placeholder="Amount"
                        value={chargeAmount}
                        onChange={(e) => setChargeAmount(e.target.value)}
                        className="w-28 rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-2 text-xs font-medium text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </form>

                  <form
                    onSubmit={handleSettle}
                    className="space-y-3 border-t border-stone-100 pt-4"
                  >
                    <h3 className="text-sm font-semibold">Settle Payment</h3>
                    <div className="flex gap-2">
                      <select
                        value={settleMethod}
                        onChange={(e) =>
                          setSettleMethod(e.target.value as 'CASH' | 'EDC' | 'QRIS')
                        }
                        className="rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
                      >
                        <option value="CASH">CASH</option>
                        <option value="EDC">EDC</option>
                        <option value="QRIS">QRIS</option>
                      </select>
                      <input
                        type="number"
                        required
                        min={1}
                        value={settleAmount}
                        onChange={(e) => setSettleAmount(e.target.value)}
                        className="flex-1 rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs"
                      />
                      <button
                        type="submit"
                        disabled={busy || data.folio.balanceCents <= 0}
                        className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-40"
                      >
                        Settle
                      </button>
                    </div>
                  </form>
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function PmsFolioDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-50">
          <div className="h-14 border-b border-stone-200 bg-white" />
          <main className="mx-auto max-w-5xl px-6 py-8">
            <div className="h-64 animate-pulse rounded-xl border border-stone-200 bg-white" />
          </main>
        </div>
      }
    >
      <PmsFolioDetailContent />
    </Suspense>
  );
}
