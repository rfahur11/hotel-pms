'use client';

import { useEffect, useRef, useState } from 'react';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { enUS, id as idLocale } from 'date-fns/locale';
import { Calendar as CalendarIcon, RotateCcw } from 'lucide-react';
import type { DateRange, Modifiers } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface DateRangePickerProps {
  checkIn: string;
  checkOut: string;
  onChange: (nextCheckIn: string, nextCheckOut: string) => void;
  className?: string;
}

function toLocalDate(iso: string): Date | undefined {
  if (!iso) return undefined;
  const parsed = parseISO(iso);
  if (Number.isNaN(parsed.getTime())) return undefined;
  parsed.setHours(0, 0, 0, 0);
  return parsed;
}

export function DateRangePicker({
  checkIn,
  checkOut,
  onChange,
  className,
}: DateRangePickerProps) {
  const { locale } = useLanguage();
  const isId = locale === 'id';
  const dfLocale = isId ? idLocale : enUS;

  const [open, setOpen] = useState(false);
  const [today, setToday] = useState<Date | undefined>(undefined);
  const [isDesktop, setIsDesktop] = useState(true);
  const [draftRange, setDraftRange] = useState<DateRange | undefined>(undefined);
  const [activeStep, setActiveStep] = useState<'check-in' | 'check-out'>('check-in');
  const [hoveredDay, setHoveredDay] = useState<Date | undefined>(undefined);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open || !triggerRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry && !entry.isIntersecting) {
          setOpen(false);
          setHoveredDay(undefined);
        }
      },
      {
        threshold: 0,
        // Close before trigger slides behind the sticky/fixed header (~64px)
        rootMargin: '-64px 0px 0px 0px',
      }
    );

    observer.observe(triggerRef.current);
    return () => observer.disconnect();
  }, [open]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      setToday(now);
    });

    const mq = window.matchMedia('(min-width: 768px)');
    const syncViewport = () => setIsDesktop(mq.matches);
    syncViewport();
    mq.addEventListener('change', syncViewport);

    return () => {
      window.cancelAnimationFrame(raf);
      mq.removeEventListener('change', syncViewport);
    };
  }, []);

  const committedFrom = toLocalDate(checkIn);
  const committedTo = toLocalDate(checkOut);

  const draftNights =
    draftRange?.from && draftRange?.to
      ? Math.max(0, differenceInCalendarDays(draftRange.to, draftRange.from))
      : 0;

  const displayNights =
    committedFrom && committedTo
      ? Math.max(0, differenceInCalendarDays(committedTo, committedFrom))
      : 0;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    setHoveredDay(undefined);
    if (nextOpen) {
      setDraftRange(
        committedFrom ? { from: committedFrom, to: committedTo } : undefined,
      );
      setActiveStep(committedFrom && !committedTo ? 'check-out' : 'check-in');
    }
  }

  function handleDayClick(day: Date, modifiers: Modifiers) {
    if (modifiers.disabled) return;
    const clicked = new Date(day);
    clicked.setHours(0, 0, 0, 0);

    // If user is picking check-in OR a complete range already exists -> start fresh
    if (
      activeStep === 'check-in' ||
      !draftRange?.from ||
      (draftRange.from && draftRange.to)
    ) {
      setDraftRange({ from: clicked, to: undefined });
      setHoveredDay(undefined);
      setActiveStep('check-out');
      return;
    }

    // Clicked earlier or same day while picking check-out -> treat as new check-in
    if (clicked <= draftRange.from) {
      setDraftRange({ from: clicked, to: undefined });
      setHoveredDay(undefined);
      setActiveStep('check-out');
      return;
    }

    // Complete draft range; commit only on explicit Apply click
    setDraftRange({ from: draftRange.from, to: clicked });
    setHoveredDay(undefined);
    setActiveStep('check-in');
  }

  function handleClear() {
    setDraftRange(undefined);
    setHoveredDay(undefined);
    setActiveStep('check-in');
    onChange('', '');
  }

  function handleApply() {
    if (!draftRange?.from || !draftRange?.to) return;
    onChange(
      format(draftRange.from, 'yyyy-MM-dd'),
      format(draftRange.to, 'yyyy-MM-dd'),
    );
    setOpen(false);
  }

  const previewMiddle =
    draftRange?.from && !draftRange.to && hoveredDay && hoveredDay > draftRange.from
      ? { after: draftRange.from, before: hoveredDay }
      : undefined;
  const previewEnd =
    draftRange?.from && !draftRange.to && hoveredDay && hoveredDay > draftRange.from
      ? hoveredDay
      : undefined;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            ref={triggerRef}
            type="button"
            variant="outline"
            aria-label={isId ? 'Pilih tanggal check-in dan check-out' : 'Select check-in and check-out dates'}
            className={cn(
              'h-11 w-full min-w-0 max-w-full justify-between overflow-hidden rounded-lg border-input bg-background px-3 text-left font-normal text-foreground hover:bg-secondary/60',
              className
            )}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2 truncate font-mono text-xs sm:text-sm">
              <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
              {committedFrom ? (
                committedTo ? (
                  <>
                    <span className="truncate">
                      {format(committedFrom, 'EEE, dd MMM', { locale: dfLocale })}
                    </span>
                    <span className="text-muted-foreground">→</span>
                    <span className="truncate">
                      {format(committedTo, 'EEE, dd MMM', { locale: dfLocale })}
                    </span>
                  </>
                ) : (
                  <span className="truncate">
                    {format(committedFrom, 'EEE, dd MMM', { locale: dfLocale })} → Check-out
                  </span>
                )
              ) : (
                <span className="font-sans text-muted-foreground">
                  {isId ? 'Pilih tanggal menginap' : 'Select stay dates'}
                </span>
              )}
            </span>
            {displayNights > 0 && (
              <span className="ml-2 shrink-0 rounded-full bg-accent px-2.5 py-0.5 font-mono text-[11px] font-medium text-accent-foreground">
                {displayNights}{' '}
                {isId ? 'malam' : displayNights === 1 ? 'night' : 'nights'}
              </span>
            )}
          </Button>
        }
      />
      {open && (
        <PopoverContent
          side="bottom"
          align="start"
          collisionAvoidance={{
            side: 'none',
            align: 'shift',
            fallbackAxisSide: 'none',
          }}
          positionerClassName="z-30"
          className="z-30 w-[calc(100vw-2rem)] p-5 md:w-auto md:min-w-[640px]"
        >
        {/* Top Header + Two-Column Check-In / Check-Out Summary Strip */}
        <div className="mb-4 space-y-3 border-b border-border pb-4">
          <p className="text-sm font-semibold tracking-tight text-foreground">
            {isId ? 'Pilih Tanggal Menginap' : 'Select Stay Dates'}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setActiveStep('check-in')}
              className={cn(
                'rounded-lg border px-3 py-2 text-left transition',
                activeStep === 'check-in'
                  ? 'border-[var(--brand-accent)] bg-[#E8F1EC]/60 ring-1 ring-[var(--brand-accent)]/30'
                  : 'border-border bg-secondary/40 hover:border-[var(--brand-accent)]/40',
              )}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Check-In
              </p>
              <p className="mt-0.5 font-mono text-xs font-medium text-foreground sm:text-sm">
                {draftRange?.from ? (
                  format(draftRange.from, 'EEE, dd MMM yyyy', { locale: dfLocale })
                ) : (
                  <span className="font-sans font-normal text-muted-foreground">
                    {isId ? 'Pilih tanggal check-in' : 'Select check-in date'}
                  </span>
                )}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setActiveStep('check-out')}
              className={cn(
                'rounded-lg border px-3 py-2 text-left transition',
                activeStep === 'check-out'
                  ? 'border-[var(--brand-accent)] bg-[#E8F1EC]/60 ring-1 ring-[var(--brand-accent)]/30'
                  : 'border-border bg-secondary/40 hover:border-[var(--brand-accent)]/40',
              )}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Check-Out
              </p>
              <p className="mt-0.5 font-mono text-xs font-medium text-foreground sm:text-sm">
                {draftRange?.to ? (
                  format(draftRange.to, 'EEE, dd MMM yyyy', { locale: dfLocale })
                ) : (
                  <span className="font-sans font-normal text-muted-foreground">
                    {isId ? 'Pilih tanggal check-out' : 'Select check-out date'}
                  </span>
                )}
              </p>
            </button>
          </div>
        </div>

        {/* Spacious Two-Month Traveloka-Style Calendar */}
        <div onMouseLeave={() => setHoveredDay(undefined)}>
          <Calendar
            mode="range"
            numberOfMonths={isDesktop ? 2 : 1}
            showOutsideDays={false}
            selected={draftRange}
            onSelect={() => {}}
            onDayClick={handleDayClick}
            onDayMouseEnter={(day) => {
              if (draftRange?.from && !draftRange.to && day > draftRange.from) {
                setHoveredDay(day);
              }
            }}
            className="w-full p-0 [--cell-size:2.35rem]"
            classNames={{
              months: 'relative flex flex-col gap-6 md:flex-row md:gap-10',
              weekdays: 'flex [&>th:first-child]:text-rose-600',
              range_start: 'rounded-l-md bg-[var(--brand-accent)] text-white',
              range_end: 'rounded-r-md bg-[var(--brand-accent)] text-white',
              range_middle: 'rounded-none bg-[#F5EFE6] text-[#1C2420]',
            }}
            modifiers={{
              sunday: (date: Date) =>
                date.getDay() === 0 && (!today || date >= today),
              ...(previewMiddle ? { previewMiddle } : {}),
              ...(previewEnd ? { previewEnd } : {}),
            }}
            modifiersClassNames={{
              sunday: 'text-rose-600 font-medium',
              today: 'bg-[#F5EFE6] underline decoration-2 underline-offset-4',
              previewMiddle:
                'rounded-none border-y border-dashed border-[#133C2D]/40 bg-[#F5EFE6]/80 text-[#1C2420]',
              previewEnd:
                'rounded-r-md border border-dashed border-[#133C2D]/60 bg-[#F5EFE6] text-[#133C2D] font-medium',
            }}
            disabled={today ? { before: today } : undefined}
            defaultMonth={draftRange?.from ?? committedFrom ?? today}
          />
        </div>

        {/* Footer with Draft Night Count, Clear & Apply */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
          <p className="font-mono text-xs text-muted-foreground">
            {draftNights > 0
              ? isId
                ? `${draftNights} malam dipilih`
                : `${draftNights} ${draftNights === 1 ? 'night' : 'nights'} selected`
              : draftRange?.from
                ? isId
                  ? 'Pilih tanggal check-out'
                  : 'Select check-out date'
                : isId
                  ? 'Pilih tanggal check-in'
                  : 'Select check-in date'}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClear}
              className="gap-1 text-xs"
            >
              <RotateCcw className="h-3 w-3" />
              {isId ? 'Reset' : 'Clear'}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!draftRange?.from || !draftRange?.to}
              onClick={handleApply}
              className="bg-[#133C2D] text-xs text-white hover:bg-[#0F2D25]"
            >
              {isId ? 'Terapkan' : 'Apply'}
            </Button>
          </div>
        </div>
        </PopoverContent>
      )}
    </Popover>
  );
}
