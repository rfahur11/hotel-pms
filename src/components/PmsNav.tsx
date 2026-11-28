'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BedDouble, ClipboardList, Film, LogOut, Settings } from 'lucide-react';

export function PmsNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [hotelName, setHotelName] = useState('Hotel PMS');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/settings');
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json?.settings?.hotelName) {
          setHotelName(`${json.settings.hotelName} PMS`);
        }
      } catch {
        // Ignore non-critical nav label fetch
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    await fetch('/api/pms/auth/logout', { method: 'POST' });
    router.push('/pms/login');
  }

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-6">
          <Link href="/pms" className="text-sm font-semibold text-stone-900">
            {hotelName}
          </Link>
          <nav className="flex items-center gap-4 text-xs font-medium">
            <Link
              href="/pms"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 ${
                pathname === '/pms'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Front Desk
            </Link>
            <Link
              href="/pms/rooms"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 ${
                pathname === '/pms/rooms'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <BedDouble className="h-3.5 w-3.5" />
              Room Board
            </Link>
            <Link
              href="/pms/social"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 ${
                pathname === '/pms/social'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              Social Videos
            </Link>
            <Link
              href="/pms/settings"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 ${
                pathname === '/pms/settings'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              Settings
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            Public Site
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
