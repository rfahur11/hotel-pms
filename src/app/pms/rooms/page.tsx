'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  BedDouble,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { PmsNav } from '@/components/PmsNav';
import type { PhysicalRoomItem } from '@/components/PhysicalRoomsPanel';
import type { RoomTypeFormState } from '@/components/RoomTypeDrawer';

const BallroomAdminTab = dynamic(
  () => import('@/components/BallroomAdminTab').then((m) => m.BallroomAdminTab),
  { ssr: false }
);
const FeaturedBundlesTab = dynamic(
  () => import('@/components/FeaturedBundlesTab').then((m) => m.FeaturedBundlesTab),
  { ssr: false }
);
const PhysicalRoomsPanel = dynamic(
  () => import('@/components/PhysicalRoomsPanel').then((m) => m.PhysicalRoomsPanel),
  { ssr: false }
);
const RoomTypeDrawer = dynamic(
  () => import('@/components/RoomTypeDrawer').then((m) => m.RoomTypeDrawer),
  { ssr: false }
);
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrencyIDR } from '@/lib/format';
import { useLanguage } from '@/lib/i18n';
import { useOnDataInvalidated } from '@/hooks/useServerlessLiveSync';

interface RoomTypeRow {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  baseRateCents: number;
  sizeSqm: number;
  bedType: string;
  maxGuests: number;
  amenities: string[];
  images: string[];
  isActive: boolean;
}

const EMPTY_FORM: RoomTypeFormState = {
  id: 0,
  name: '',
  slug: '',
  category: 'Standard & Deluxe',
  baseRateCents: 300000,
  sizeSqm: 22,
  bedType: '1 Queen Bed',
  maxGuests: 2,
  description: '',
  amenities: ['AC', 'Wi-Fi', 'Smart TV'],
  images: ['/images/paradise/room-deluxe.jpg'],
  isActive: true,
};

export default function AdminRoomsRatesPage() {
  const { t } = useLanguage();
  const copy = t.pmsRooms;
  const [activeTab, setActiveTab] = useState<'rooms' | 'physical' | 'bundles' | 'ballroom'>('rooms');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roomTypes, setRoomTypes] = useState<RoomTypeRow[]>([]);
  const [physicalRooms, setPhysicalRooms] = useState<PhysicalRoomItem[]>([]);
  const [quickAddRoomTypeId, setQuickAddRoomTypeId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<RoomTypeFormState>(EMPTY_FORM);
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

  const fetchAll = useCallback(async () => {
    const [rtRes, physRes] = await Promise.all([
      fetch('/api/pms/room-types', { cache: 'no-store' }),
      fetch('/api/pms/rooms', { cache: 'no-store' }),
    ]);
    const [rtJson, physJson] = await Promise.all([rtRes.json(), physRes.json()]);
    if (!rtRes.ok) throw new Error(rtJson?.message ?? `HTTP ${rtRes.status}`);
    if (!physRes.ok) throw new Error(physJson?.message ?? `HTTP ${physRes.status}`);
    return {
      roomTypes: (rtJson.roomTypes ?? []) as RoomTypeRow[],
      rooms: (physJson.rooms ?? []) as PhysicalRoomItem[],
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchAll();
        if (cancelled) return;
        setRoomTypes(data.roomTypes);
        setPhysicalRooms(data.rooms);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load room types.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchAll]);

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAll();
      setRoomTypes(data.roomTypes);
      setPhysicalRooms(data.rooms);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load room types.');
    } finally {
      setLoading(false);
    }
  }

  useOnDataInvalidated(reload);

  const countsByType = useMemo(() => {
    const map = new Map<number, { total: number; maintenance: number }>();
    for (const r of physicalRooms) {
      const curr = map.get(r.roomTypeId) ?? { total: 0, maintenance: 0 };
      curr.total += 1;
      if (r.status === 'MAINTENANCE') curr.maintenance += 1;
      map.set(r.roomTypeId, curr);
    }
    return map;
  }, [physicalRooms]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setSlugEdited(false);
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEdit(rt: RoomTypeRow) {
    setForm({
      id: rt.id,
      name: rt.name,
      slug: rt.slug,
      category: rt.category,
      baseRateCents: rt.baseRateCents,
      sizeSqm: rt.sizeSqm,
      bedType: rt.bedType,
      maxGuests: rt.maxGuests,
      description: rt.description,
      amenities: [...rt.amenities],
      images: [...rt.images],
      isActive: rt.isActive,
    });
    setSlugEdited(true);
    setFormError(null);
    setDrawerOpen(true);
  }

  async function toggleActive(rt: RoomTypeRow) {
    try {
      const res = await fetch(`/api/pms/room-types/${rt.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !rt.isActive }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setRoomTypes((prev) =>
        prev.map((item) =>
          item.id === rt.id ? { ...item, isActive: !rt.isActive } : item,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Toggle failed.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const payload = {
      name: form.name,
      slug: form.slug,
      category: form.category,
      baseRateCents: Number(form.baseRateCents),
      sizeSqm: Number(form.sizeSqm),
      bedType: form.bedType,
      maxGuests: Number(form.maxGuests),
      description: form.description,
      amenities: form.amenities,
      images: form.images,
      isActive: form.isActive,
    };

    try {
      const isEdit = form.id > 0;
      const res = await fetch(
        isEdit ? `/api/pms/room-types/${form.id}` : '/api/pms/room-types',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setDrawerOpen(false);
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PmsNav />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {copy.title}
            </h1>
            <p className="text-xs text-slate-600">{copy.subtitle}</p>
          </div>
          <div className="flex items-center gap-2.5">
            {(activeTab === 'rooms' || activeTab === 'physical') && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void reload()}
                className="gap-1.5 border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {copy.refresh}
              </Button>
            )}
            {activeTab === 'rooms' && (
              <Button
                type="button"
                onClick={openCreate}
                className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                {copy.addRoomType}
              </Button>
            )}
          </div>
        </div>

        {/* Secondary Tab Bar: Room Types | Physical Rooms | Featured Packages */}
        <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('rooms')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'rooms'
                ? 'bg-[var(--brand-accent)] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {copy.tabRoomTypes}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('physical')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'physical'
                ? 'bg-[var(--brand-accent)] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>{copy.tabPhysicalRooms}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                activeTab === 'physical'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {physicalRooms.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bundles')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'bundles'
                ? 'bg-[var(--brand-accent)] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {copy.tabBundles}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ballroom')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'ballroom'
                ? 'bg-[var(--brand-accent)] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {copy.tabBallroom}
          </button>
        </div>

        {activeTab === 'bundles' ? (
          <FeaturedBundlesTab />
        ) : activeTab === 'ballroom' ? (
          <BallroomAdminTab />
        ) : activeTab === 'physical' ? (
          <PhysicalRoomsPanel
            rooms={physicalRooms}
            roomTypes={roomTypes.map((rt) => ({
              id: rt.id,
              name: rt.name,
              isActive: rt.isActive,
            }))}
            onChanged={reload}
            quickAddRoomTypeId={quickAddRoomTypeId}
            onQuickAddConsumed={() => setQuickAddRoomTypeId(null)}
          />
        ) : (
          <>

        {loading && (
          <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
        )}

        {!loading && error && (
          <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void reload()}
              className="border-rose-300 bg-white text-rose-800"
            >
              <RefreshCw className="mr-1 h-3 w-3" />
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {roomTypes.map((rt) => {
              const cover = rt.images[0];
              const showPlaceholder = !cover || brokenImages[rt.id];
              const counts = countsByType.get(rt.id) ?? { total: 0, maintenance: 0 };
              return (
                <Card
                  key={rt.id}
                  className={!rt.isActive ? 'border-slate-200 opacity-75' : 'border-slate-200'}
                >
                  <CardContent className="flex flex-col justify-between gap-4 p-4 sm:p-5">
                    <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:gap-4">
                      {/* Cover Image / Placeholder */}
                      <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-stone-100 sm:h-20 sm:w-24 sm:rounded-lg">
                        {!showPlaceholder ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cover}
                            alt={rt.name}
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [rt.id]: true }))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-stone-400">
                            <BedDouble className="h-6 w-6 sm:h-5 sm:w-5" />
                            <span className="text-[11px] font-medium sm:hidden">
                              No photo
                            </span>
                          </div>
                        )}

                        {/* Mobile Overlay Status Badge */}
                        <span
                          className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs sm:hidden ${
                            rt.isActive
                              ? 'bg-emerald-50/95 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100/95 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {rt.isActive ? (
                            <>
                              <Eye className="h-3 w-3 text-emerald-700" />
                              {copy.active}
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3 text-slate-500" />
                              {copy.hidden}
                            </>
                          )}
                        </span>
                      </div>

                      {/* Room Details */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                          <div className="min-w-0">
                            <h2 className="truncate font-serif text-lg font-semibold text-slate-900">
                              {rt.name}
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant="secondary"
                                className="bg-slate-100 text-[11px] font-medium text-slate-700"
                              >
                                {rt.category}
                              </Badge>
                              <Badge
                                variant="outline"
                                className="border-slate-200 bg-slate-50 font-mono text-[10px] text-slate-700"
                              >
                                {counts.total} {copy.unitsCount}
                                {counts.maintenance > 0 ? ` · ${counts.maintenance} ${copy.maintCount}` : ''}
                              </Badge>
                            </div>
                          </div>
                          <p className="shrink-0 font-mono text-sm font-semibold text-[var(--brand-accent)]">
                            {formatCurrencyIDR(rt.baseRateCents)}
                            <span className="font-sans text-xs font-normal text-slate-500 sm:hidden">
                              {' '}
                              {copy.perNight}
                            </span>
                          </p>
                        </div>

                        <p className="font-mono text-[11px] leading-relaxed text-slate-600 break-words">
                          /{rt.slug} · {rt.sizeSqm} m² · {rt.bedType} · Max {rt.maxGuests}
                        </p>
                      </div>
                    </div>

                    <p className="line-clamp-2 text-xs text-slate-600">
                      {rt.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3 sm:flex sm:items-center sm:justify-between">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void toggleActive(rt)}
                        className="min-h-[44px] w-full gap-1.5 text-xs text-slate-700 sm:min-h-0 sm:w-auto"
                      >
                        {rt.isActive ? (
                          <>
                            <Eye className="h-3.5 w-3.5 text-emerald-700" />
                            <span>{copy.active}</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                            <span>{copy.hidden}</span>
                          </>
                        )}
                      </Button>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setActiveTab('physical');
                            setQuickAddRoomTypeId(rt.id);
                          }}
                          className="min-h-[44px] gap-1 text-xs text-slate-700 sm:min-h-0"
                        >
                          {copy.addUnitQuick}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(rt)}
                          className="min-h-[44px] w-full gap-1.5 text-xs text-slate-700 sm:min-h-0 sm:w-auto"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{copy.editRoomType}</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
          </>
        )}
      </main>

      <RoomTypeDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        form={form}
        setForm={setForm}
        slugEdited={slugEdited}
        setSlugEdited={setSlugEdited}
        saving={saving}
        formError={formError}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
