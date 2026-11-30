'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  DoorClosed,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { broadcastParadiseSync } from '@/lib/broadcast';

export interface PhysicalRoomItem {
  id: number;
  roomNumber: string;
  floor: number;
  status: 'CLEAN' | 'DIRTY' | 'OCCUPIED' | 'MAINTENANCE';
  housekeepingStatus: 'CLEAN' | 'DIRTY' | 'OCCUPIED' | 'MAINTENANCE';
  roomTypeId: number;
  roomTypeName: string;
}

export interface RoomTypeOption {
  id: number;
  name: string;
  isActive: boolean;
}

interface PhysicalRoomsPanelProps {
  rooms: PhysicalRoomItem[];
  roomTypes: RoomTypeOption[];
  onChanged: () => Promise<void> | void;
  quickAddRoomTypeId?: number | null;
  onQuickAddConsumed?: () => void;
}

interface RoomFormState {
  id: number;
  roomNumber: string;
  floor: string;
  roomTypeId: string;
  status: 'CLEAN' | 'DIRTY' | 'MAINTENANCE';
  isOccupied: boolean;
}

const STATUS_BADGE: Record<PhysicalRoomItem['status'], string> = {
  CLEAN: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  DIRTY: 'border-amber-200 bg-amber-50 text-amber-800',
  OCCUPIED: 'border-sky-200 bg-sky-50 text-sky-800',
  MAINTENANCE: 'border-rose-200 bg-rose-50 text-rose-800',
};

export function PhysicalRoomsPanel({
  rooms,
  roomTypes,
  onChanged,
  quickAddRoomTypeId,
  onQuickAddConsumed,
}: PhysicalRoomsPanelProps) {
  const { t } = useLanguage();
  const copy = t.pmsRooms;

  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [floorFilter, setFloorFilter] = useState<string>('ALL');
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<RoomFormState>({
    id: 0,
    roomNumber: '',
    floor: '1',
    roomTypeId: roomTypes[0] ? String(roomTypes[0].id) : '',
    status: 'CLEAN',
    isOccupied: false,
  });

  // Open modal automatically when triggered from a Room Type card's "+ Unit" button
  const [lastQuickId, setLastQuickId] = useState<number | null>(null);
  if (quickAddRoomTypeId && quickAddRoomTypeId !== lastQuickId) {
    setLastQuickId(quickAddRoomTypeId);
    setForm({
      id: 0,
      roomNumber: '',
      floor: '1',
      roomTypeId: String(quickAddRoomTypeId),
      status: 'CLEAN',
      isOccupied: false,
    });
    setFormError(null);
    setModalOpen(true);
    onQuickAddConsumed?.();
  } else if (!quickAddRoomTypeId && lastQuickId !== null) {
    setLastQuickId(null);
  }

  const availableFloors = useMemo(() => {
    const set = new Set<number>();
    for (const r of rooms) set.add(r.floor);
    return Array.from(set).sort((a, b) => a - b);
  }, [rooms]);

  const roomTypeActiveMap = useMemo(() => {
    return new Map(roomTypes.map((rt) => [rt.id, rt.isActive]));
  }, [roomTypes]);

  const filteredRooms = useMemo(() => {
    return rooms
      .filter((r) => {
        if (typeFilter !== 'ALL' && String(r.roomTypeId) !== typeFilter) return false;
        if (floorFilter !== 'ALL' && String(r.floor) !== floorFilter) return false;
        return true;
      })
      .sort((a, b) => a.floor - b.floor || a.roomNumber.localeCompare(b.roomNumber));
  }, [rooms, typeFilter, floorFilter]);

  function openCreate() {
    setForm({
      id: 0,
      roomNumber: '',
      floor: '1',
      roomTypeId:
        typeFilter !== 'ALL'
          ? typeFilter
          : roomTypes[0]
            ? String(roomTypes[0].id)
            : '',
      status: 'CLEAN',
      isOccupied: false,
    });
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(r: PhysicalRoomItem) {
    const fallbackStatus: 'CLEAN' | 'DIRTY' | 'MAINTENANCE' =
      r.housekeepingStatus === 'OCCUPIED' ? 'CLEAN' : r.housekeepingStatus;
    setForm({
      id: r.id,
      roomNumber: r.roomNumber,
      floor: String(r.floor),
      roomTypeId: String(r.roomTypeId),
      status: fallbackStatus,
      isOccupied: r.status === 'OCCUPIED',
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    setActionError(null);

    try {
      const isEdit = form.id > 0;
      const payload: Record<string, unknown> = {
        roomNumber: form.roomNumber.trim(),
        floor: Number(form.floor),
        roomTypeId: Number(form.roomTypeId),
      };
      if (!form.isOccupied) {
        payload.status = form.status;
      }

      const res = await fetch(
        isEdit ? `/api/pms/rooms/${form.id}` : '/api/pms/rooms',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);

      setModalOpen(false);
      broadcastParadiseSync('rooms');
      await onChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save physical room.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(r: PhysicalRoomItem) {
    if (!window.confirm(copy.deleteConfirm)) return;
    setDeletingId(r.id);
    setActionError(null);
    try {
      const res = await fetch(`/api/pms/rooms/${r.id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      broadcastParadiseSync('rooms');
      await onChanged();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete room.');
    } finally {
      setDeletingId(null);
    }
  }

  function statusLabel(status: PhysicalRoomItem['status']): string {
    switch (status) {
      case 'CLEAN':
        return copy.statusClean;
      case 'DIRTY':
        return copy.statusDirty;
      case 'OCCUPIED':
        return copy.statusOccupied;
      case 'MAINTENANCE':
        return copy.statusMaintenance;
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <DoorClosed className="h-4 w-4 text-[var(--brand-accent)]" />
            {copy.physicalTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">{copy.physicalSubtitle}</p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={openCreate}
          disabled={roomTypes.length === 0}
          className="gap-1.5 bg-[var(--brand-accent)] text-white hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" />
          {copy.addPhysicalRoom}
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label={copy.roomTypeLabel}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[var(--brand-accent)] focus:outline-none"
        >
          <option value="ALL">{copy.allTypes}</option>
          {roomTypes.map((rt) => (
            <option key={rt.id} value={String(rt.id)}>
              {rt.name}
            </option>
          ))}
        </select>

        <select
          aria-label={copy.floorLabel}
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[var(--brand-accent)] focus:outline-none"
        >
          <option value="ALL">{copy.allFloors}</option>
          {availableFloors.map((fl) => (
            <option key={fl} value={String(fl)}>
              {copy.floorPrefix} {fl}
            </option>
          ))}
        </select>

        <span className="ml-auto font-mono text-xs text-slate-500">
          {filteredRooms.length} {copy.unitsCount}
        </span>
      </div>

      {actionError && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {filteredRooms.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <BedDouble className="mx-auto h-6 w-6 text-slate-400" />
          <p className="mt-2 text-xs font-medium text-slate-600">
            {copy.noPhysicalRooms}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRooms.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-slate-900">
                    {copy.roomPrefix} {r.roomNumber}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      'font-mono text-[10px] font-semibold',
                      STATUS_BADGE[r.status],
                    )}
                  >
                    {statusLabel(r.status)}
                  </Badge>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {copy.floorPrefix} {r.floor} · {r.roomTypeName}
                  {roomTypeActiveMap.get(r.roomTypeId) === false && (
                    <span className="ml-1 text-[11px] text-slate-400">
                      {copy.hiddenTypeTag}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  aria-label={`Edit ${r.roomNumber}`}
                  onClick={() => openEdit(r)}
                  className="border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  aria-label={`Delete ${r.roomNumber}`}
                  disabled={deletingId === r.id || r.status === 'OCCUPIED'}
                  onClick={() => void handleDelete(r)}
                  className="border-slate-200 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {form.id > 0 ? copy.editPhysicalRoom : copy.addPhysicalRoom}
            </DialogTitle>
            <DialogDescription>{copy.physicalSubtitle}</DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="phys-room-number" className="text-xs">
                  {copy.roomNumberLabel}
                </Label>
                <Input
                  id="phys-room-number"
                  required
                  value={form.roomNumber}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, roomNumber: e.target.value }))
                  }
                  placeholder={copy.roomNumberPlaceholder}
                  className="font-mono text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phys-room-floor" className="text-xs">
                  {copy.floorLabel}
                </Label>
                <Input
                  id="phys-room-floor"
                  type="number"
                  min={1}
                  max={99}
                  required
                  value={form.floor}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, floor: e.target.value }))
                  }
                  className="font-mono text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phys-room-type" className="text-xs">
                {copy.roomTypeLabel}
              </Label>
              <select
                id="phys-room-type"
                required
                value={form.roomTypeId}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, roomTypeId: e.target.value }))
                }
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[var(--brand-accent)] focus:outline-none"
              >
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={String(rt.id)}>
                    {rt.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phys-room-status" className="text-xs">
                {copy.statusLabel}
              </Label>
              <select
                id="phys-room-status"
                disabled={form.isOccupied}
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value as RoomFormState['status'],
                  }))
                }
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[var(--brand-accent)] focus:outline-none disabled:opacity-60"
              >
                <option value="CLEAN">{copy.statusClean}</option>
                <option value="DIRTY">{copy.statusDirty}</option>
                <option value="MAINTENANCE">{copy.statusMaintenanceFull}</option>
              </select>
            </div>

            {formError && (
              <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
              >
                {copy.cancel}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="bg-[var(--brand-accent)] text-white hover:opacity-90"
              >
                {saving
                  ? '...'
                  : form.id > 0
                    ? copy.saveRoom
                    : copy.createRoom}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
