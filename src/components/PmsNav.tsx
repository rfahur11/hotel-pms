'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import {
  BedDouble,
  ClipboardList,
  ExternalLink,
  Film,
  LogOut,
  Menu,
  Settings,
  Tags,
  X,
} from 'lucide-react';
import { useLanguage, type Locale } from '@/lib/i18n';
import { cn } from '@/lib/utils';

function PmsLanguagePill({
  locale,
  onChange,
}: {
  locale: Locale;
  onChange: (next: Locale) => void;
}) {
  return (
    <div
      role="group"
      aria-label="PMS Language switcher"
      className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold"
    >
      {(['id', 'en'] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code)}
            className={cn(
              'rounded-full px-2 py-0.5 uppercase transition-colors',
              active
                ? 'bg-[var(--brand-accent)] text-white'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

export function PmsNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, t } = useLanguage();
  const [hotelName, setHotelName] = useState('Hotel PMS');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<{ syncing?: boolean }>).detail;
      setSyncing(Boolean(detail?.syncing));
    };
    window.addEventListener('paradise:pms-sync', onSync);
    return () => window.removeEventListener('paradise:pms-sync', onSync);
  }, []);

  const navItems = [
    { href: '/pms', label: t.pmsNav.frontDesk, icon: ClipboardList },
    { href: '/pms/room-board', label: t.pmsNav.roomBoard, icon: BedDouble },
    { href: '/pms/rooms', label: t.pmsNav.roomsRates, icon: Tags },
    { href: '/pms/social', label: t.pmsNav.socialVideos, icon: Film },
    { href: '/pms/settings', label: t.pmsNav.settings, icon: Settings },
  ] as const;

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
    setMobileOpen(false);
    await fetch('/api/pms/auth/logout', { method: 'POST' });
    router.push('/pms/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-6 md:py-3.5">
        <div className="flex min-w-0 items-center gap-5">
          <Link
            href="/pms"
            className="min-w-0 truncate text-sm font-semibold text-slate-900"
          >
            {hotelName}
          </Link>

          {/* Desktop Horizontal Navigation */}
          <nav className="hidden items-center gap-1.5 text-xs font-medium md:flex lg:gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-colors ${
                    isActive
                      ? 'bg-[var(--brand-accent)] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          <span
            aria-live="polite"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
              syncing
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                syncing ? 'animate-ping bg-emerald-600' : 'bg-emerald-500'
              )}
            />
            {syncing ? 'Syncing...' : 'Live'}
          </span>
          <PmsLanguagePill locale={locale} onChange={setLocale} />
          <Link
            href="/"
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {t.pmsNav.publicSite}
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t.pmsNav.logout}
          </button>
        </div>

        {/* Mobile Hamburger Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label={t.pmsNav.openMenu}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs md:hidden" />
          <DialogPrimitive.Popup
            aria-label="PMS Navigation"
            className="fixed inset-y-0 right-0 z-50 flex h-dvh w-72 max-w-[85vw] flex-col justify-between border-l border-slate-200 bg-white p-5 shadow-2xl outline-none md:hidden"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <span className="truncate text-sm font-semibold text-slate-900">
                  {hotelName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={t.pmsNav.closeMenu}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="text-xs font-medium text-slate-600">
                  {locale === 'id' ? 'Bahasa' : 'Language'}
                </span>
                <PmsLanguagePill locale={locale} onChange={setLocale} />
              </div>

              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[var(--brand-accent)] text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <span>{t.pmsNav.publicSite}</span>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-100"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.pmsNav.logout}</span>
              </button>
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </header>
  );
}
