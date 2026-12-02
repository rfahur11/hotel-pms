'use client';

import { useState } from 'react';
import { Baby, BedDouble, Minus, Plus, User, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface GuestsRoomsValue {
  adults: number;
  children: number;
  rooms: number;
}

interface GuestsRoomsPickerProps {
  adults: number;
  childrenCount: number;
  rooms: number;
  onChange: (next: GuestsRoomsValue) => void;
  className?: string;
}

interface StepperRowProps {
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  value: number;
  min: number;
  max: number;
  onDecrement: () => void;
  onIncrement: () => void;
}

function StepperRow({
  icon,
  label,
  sublabel,
  value,
  min,
  max,
  onDecrement,
  onIncrement,
}: StepperRowProps) {
  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
          {icon}
        </span>
        <div>
          <p className="text-sm font-medium text-foreground">{label}</p>
          {sublabel && (
            <p className="text-[11px] text-muted-foreground">{sublabel}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={atMin}
          onClick={onDecrement}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            atMin
              ? 'cursor-not-allowed opacity-40'
              : 'hover:border-primary/40 hover:bg-accent active:bg-[#133C2D] active:text-white'
          )}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <span className="w-6 text-center font-mono text-sm font-semibold text-foreground">
          {value}
        </span>

        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={atMax}
          onClick={onIncrement}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            atMax
              ? 'cursor-not-allowed opacity-40'
              : 'hover:border-primary/40 hover:bg-accent active:bg-[#133C2D] active:text-white'
          )}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function GuestsRoomsPicker({
  adults,
  childrenCount,
  rooms,
  onChange,
  className,
}: GuestsRoomsPickerProps) {
  const { locale } = useLanguage();
  const isId = locale === 'id';
  const [open, setOpen] = useState(false);

  const summary = isId
    ? `${adults} Dewasa, ${childrenCount} Anak, ${rooms} Kamar`
    : `${adults} ${adults === 1 ? 'Adult' : 'Adults'}, ${childrenCount} ${
        childrenCount === 1 ? 'Child' : 'Children'
      }, ${rooms} ${rooms === 1 ? 'Room' : 'Rooms'}`;

  function updateAdults(delta: number) {
    const nextAdults = Math.min(20, Math.max(1, adults + delta));
    const nextRooms = Math.min(rooms, nextAdults);
    onChange({ adults: nextAdults, children: childrenCount, rooms: nextRooms });
  }

  function updateChildren(delta: number) {
    const nextChildren = Math.min(10, Math.max(0, childrenCount + delta));
    onChange({ adults, children: nextChildren, rooms });
  }

  function updateRooms(delta: number) {
    const nextRooms = Math.min(10, Math.max(1, rooms + delta));
    const nextAdults = Math.min(20, Math.max(adults, nextRooms));
    onChange({ adults: nextAdults, children: childrenCount, rooms: nextRooms });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            aria-label="Select guests and rooms"
            className={cn(
              'h-11 w-full min-w-0 max-w-full justify-start overflow-hidden rounded-lg border-input bg-background px-3 text-left font-normal text-foreground hover:bg-secondary/60',
              className
            )}
          >
            <Users className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-xs sm:text-sm">
              {summary}
            </span>
          </Button>
        }
      />
      {open && (
        <PopoverContent align="end" className="w-[calc(100vw-2rem)] p-4 sm:w-80">
        <div className="divide-y divide-border">
          <StepperRow
            icon={<User className="h-4 w-4" />}
            label={isId ? 'Dewasa' : 'Adults'}
            sublabel={isId ? 'Usia 13 tahun ke atas' : 'Ages 13 or above'}
            value={adults}
            min={1}
            max={20}
            onDecrement={() => updateAdults(-1)}
            onIncrement={() => updateAdults(1)}
          />
          <StepperRow
            icon={<Baby className="h-4 w-4" />}
            label={isId ? 'Anak' : 'Children'}
            sublabel={isId ? 'Usia 0–12 tahun' : 'Ages 0–12'}
            value={childrenCount}
            min={0}
            max={10}
            onDecrement={() => updateChildren(-1)}
            onIncrement={() => updateChildren(1)}
          />
          <StepperRow
            icon={<BedDouble className="h-4 w-4" />}
            label={isId ? 'Kamar' : 'Rooms'}
            value={rooms}
            min={1}
            max={10}
            onDecrement={() => updateRooms(-1)}
            onIncrement={() => updateRooms(1)}
          />
        </div>

        <div className="mt-3 flex justify-end border-t border-border pt-3">
          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(false)}
            className="bg-[#133C2D] px-4 text-xs text-white hover:bg-[#0F2D25]"
          >
            {isId ? 'Selesai' : 'Done'}
          </Button>
        </div>
        </PopoverContent>
      )}
    </Popover>
  );
}
