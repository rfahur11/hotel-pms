'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { getThemeTokens } from '@/lib/themes';
import type { ThemePreset } from '@/services/settings';

interface PublicHeaderProps {
  hotelName?: string;
  themePreset?: ThemePreset;
}

export function PublicHeader({ hotelName, themePreset }: PublicHeaderProps) {
  const [brandName, setBrandName] = useState(hotelName ?? 'Hotel Reservation');
  const [preset, setPreset] = useState<ThemePreset>(themePreset ?? 'classic-stone');

  useEffect(() => {
    if (hotelName && themePreset) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled || !json?.settings) return;
        if (!hotelName && json.settings.hotelName) {
          setBrandName(json.settings.hotelName);
        }
        if (!themePreset && json.settings.themePreset) {
          setPreset(json.settings.themePreset);
        }
      } catch {
        // Ignore non-critical header fetch error; page body surfaces errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hotelName, themePreset]);

  const activeName = hotelName ?? brandName;
  const tokens = getThemeTokens(themePreset ?? preset);

  return (
    <header className={`border-b ${tokens.headerBorder} ${tokens.headerBg}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className={`flex items-center gap-2.5 ${tokens.textPrimary}`}>
          <Building2 className="h-5 w-5" />
          <span className="text-base font-semibold tracking-tight">{activeName}</span>
        </Link>
        <nav className={`flex items-center gap-5 text-sm font-medium ${tokens.textSecondary}`}>
          <Link href="/" className="hover:opacity-80">
            Rooms
          </Link>
          <Link href="/booking/lookup" className="hover:opacity-80">
            My Booking
          </Link>
          <Link href="/pms" className="hover:opacity-80">
            Staff PMS
          </Link>
          <Link
            href="/api-docs"
            className={`rounded-md border px-2.5 py-1 text-xs ${tokens.surfaceBorder} hover:opacity-80`}
          >
            API Docs
          </Link>
        </nav>
      </div>
    </header>
  );
}
